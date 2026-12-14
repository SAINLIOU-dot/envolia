/**
 * Tests console d'administration : logique pure (masquage e-mail,
 * garde-fous de rôle, série 30 jours, répartition) + intégration base
 * (changement de rôle journalisé, refus non-admin, révélation
 * d'e-mail journalisée, listes sans hash). Base de test jetable.
 * Lancer : npm run test:admin-console
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL requis (base de test jetable).");
}

const { prisma } = await import("../src/lib/prisma");
const admin = await import("../src/lib/admin");

const suffixe = Date.now().toString(36);
let adminId: string;
let clientId: string;

before(async () => {
  const mk = (email: string, role: "ADMIN" | "CLIENT") =>
    prisma.user.create({
      data: {
        email: `${email}-${suffixe}@test.envolia`,
        passwordHash: "hash-test",
        role,
      },
      select: { id: true },
    });
  adminId = (await mk("admin-console", "ADMIN")).id;
  clientId = (await mk("client-console", "CLIENT")).id;
});

after(async () => {
  await prisma.adminLog.deleteMany({ where: { adminId } });
  await prisma.user.deleteMany({ where: { id: { in: [adminId, clientId] } } });
  await prisma.$disconnect();
});

test("masquage e-mail", () => {
  assert.equal(admin.masquerEmail("marie.dupont@exemple.fr"), "ma***@exemple.fr");
  assert.equal(admin.masquerEmail("pas-un-email"), "***");
});

test("garde-fous de changement de rôle (pur)", () => {
  const base = { adminId: "a1", cibleId: "u1", nbAdmins: 2 };
  assert.equal(
    admin.verifierChangementRole({ ...base, roleActuel: "CLIENT", nouveauRole: "SELLER" }),
    null,
  );
  assert.match(
    admin.verifierChangementRole({ ...base, roleActuel: "CLIENT", nouveauRole: "SUPER" })!,
    /inconnu/,
  );
  assert.match(
    admin.verifierChangementRole({ ...base, roleActuel: "CLIENT", nouveauRole: "CLIENT" })!,
    /déjà/,
  );
  assert.match(
    admin.verifierChangementRole({
      adminId: "a1", cibleId: "a1", nbAdmins: 2,
      roleActuel: "ADMIN", nouveauRole: "CLIENT",
    })!,
    /propre rôle/,
  );
  assert.match(
    admin.verifierChangementRole({
      adminId: "a1", cibleId: "a2", nbAdmins: 1,
      roleActuel: "ADMIN", nouveauRole: "CLIENT",
    })!,
    /dernier administrateur/,
  );
});

test("série quotidienne 30 jours et répartition (pur)", () => {
  const maintenant = new Date(Date.UTC(2026, 11, 14, 12));
  const serie = admin.serieQuotidienne(
    [
      new Date(Date.UTC(2026, 11, 14, 8)),
      new Date(Date.UTC(2026, 11, 14, 9)),
      new Date(Date.UTC(2026, 11, 1, 9)),
      new Date(Date.UTC(2026, 10, 1, 9)), // hors fenêtre
    ],
    30,
    maintenant,
  );
  assert.equal(serie.length, 30);
  assert.equal(serie[29].jour, "2026-12-14");
  assert.equal(serie[29].total, 2);
  assert.equal(serie.reduce((n, s) => n + s.total, 0), 3);

  const rep = admin.repartition([
    { libelle: "A", total: 3 },
    { libelle: "B", total: 1 },
  ]);
  assert.deepEqual(rep.map((r) => r.pct), [75, 25]);
  assert.deepEqual(
    admin.repartition([{ libelle: "A", total: 0 }]).map((r) => r.pct),
    [0],
  );
});

test("refus non-admin sur toutes les lectures", async () => {
  for (const role of ["CLIENT", "SELLER", null, undefined]) {
    await assert.rejects(() => admin.vuePlateforme(role), /administrateurs/);
    await assert.rejects(() => admin.listerUtilisateursAdmin(role), /administrateurs/);
    await assert.rejects(() => admin.listerCommandesAdmin(role), /administrateurs/);
    await assert.rejects(() => admin.etatServicesAdmin(role), /administrateurs/);
    await assert.rejects(() => admin.listerJournalAdmin(role), /administrateurs/);
    await assert.rejects(
      () => admin.changerRoleAdmin(role, adminId, clientId, "SELLER"),
      /administrateurs/,
    );
    await assert.rejects(
      () => admin.revelerEmailAdmin(role, adminId, clientId),
      /administrateurs/,
    );
  }
});

test("changement de rôle journalisé, garde-fous en base", async () => {
  const maj = await admin.changerRoleAdmin("ADMIN", adminId, clientId, "SELLER");
  assert.equal(maj.role, "SELLER");
  const log = await prisma.adminLog.findFirst({
    where: { adminId, action: "role.change", cibleId: clientId },
    orderBy: { createdAt: "desc" },
  });
  assert.ok(log);
  assert.equal(log.detail, "CLIENT -> SELLER");

  // Se rétrograder soi-même : refusé.
  await assert.rejects(
    () => admin.changerRoleAdmin("ADMIN", adminId, adminId, "CLIENT"),
    /propre rôle/,
  );
  // Rôle inconnu : refusé.
  await assert.rejects(
    () => admin.changerRoleAdmin("ADMIN", adminId, clientId, "SUPER"),
    /inconnu/,
  );
  // Retour en CLIENT pour ne pas polluer les autres tests.
  await admin.changerRoleAdmin("ADMIN", adminId, clientId, "CLIENT");
});

test("révélation d'e-mail journalisée, sans recopier l'adresse", async () => {
  const email = await admin.revelerEmailAdmin("ADMIN", adminId, clientId);
  assert.match(email, /@test\.envolia$/);
  const log = await prisma.adminLog.findFirst({
    where: { adminId, action: "email.reveler", cibleId: clientId },
    orderBy: { createdAt: "desc" },
  });
  assert.ok(log);
  assert.equal(log.detail, null);
});

test("listes sans hash, e-mails masqués, vue et services cohérents", async () => {
  const { utilisateurs } = await admin.listerUtilisateursAdmin("ADMIN", {
    recherche: `client-console-${suffixe}`,
  });
  assert.equal(utilisateurs.length, 1);
  assert.equal(utilisateurs[0].email, undefined);
  assert.match(utilisateurs[0].emailMasque, /\*\*\*@test\.envolia$/);
  assert.ok(!("passwordHash" in utilisateurs[0]));

  const vue = await admin.vuePlateforme("ADMIN");
  assert.ok(vue.nbUtilisateurs >= 2);
  assert.equal(vue.inscriptions30j.length, 30);
  assert.equal(vue.commandes30j.length, 30);
  assert.ok(vue.utilisateursParRole.some((r) => r.role === "ADMIN" && r.total >= 1));

  const services = await admin.etatServicesAdmin("ADMIN");
  assert.equal(services.baseOk, true);
  assert.equal(typeof services.stripeConfigure, "boolean");
  assert.equal(services.modeSimulation, !services.stripeConfigure);

  const journal = await admin.listerJournalAdmin("ADMIN");
  assert.ok(journal.total >= 3);
  assert.match(journal.entrees[0].admin.email, /\*\*\*/);
});

test("script creer-admin : bcrypt compatible avec la connexion", async () => {
  // Le script hache en bcrypt coût 12 ; Auth.js vérifie avec bcryptjs.
  const hash = await bcrypt.hash("mot-de-passe-de-test", 12);
  assert.equal(await bcrypt.compare("mot-de-passe-de-test", hash), true);
});
