import "server-only";
import { teamSizeEnum, type NewUser } from "@/lib/db/schema";
import { PLAN_IDS, type PlanId } from "@/lib/pricing";
import { MAX_PASSWORD, MIN_PASSWORD, normalizeEmail } from "./password";

// Server-side checks for the sign-up and onboarding forms. The forms check the
// same things, but the server can't trust them (docs/WebAuth-Architecture.md, section 7).

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_TEXT = 200;
const MAX_EMAIL = 254;

type TeamSize = NonNullable<NewUser["teamSize"]>;
export type Company = { companyName: string; companyAddress: string; teamSize: TeamSize };
export type SignUpInput = Company & { email: string; password: string };
type Field = keyof SignUpInput | "plan" | "name";
export type FieldErrors = Partial<Record<Field, string>>;
type Parsed<T> = { ok: true; data: T } | { ok: false; errors: FieldErrors };

function fields(body: unknown) {
  const raw = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const text = (name: Field) => (typeof raw[name] === "string" ? (raw[name] as string).trim() : "");
  const password = typeof raw.password === "string" ? raw.password : "";
  return { text, password };
}

function isTeamSize(value: string): value is TeamSize {
  return (teamSizeEnum.enumValues as readonly string[]).includes(value);
}

function isPlan(value: string): value is PlanId {
  return (PLAN_IDS as readonly string[]).includes(value);
}

export function parseCompany(body: unknown): Parsed<Company> {
  const { text } = fields(body);
  const companyName = text("companyName");
  const companyAddress = text("companyAddress");
  const teamSize = text("teamSize");

  const errors: FieldErrors = {};
  if (!companyName) errors.companyName = "Enter your company name";
  else if (companyName.length > MAX_TEXT) errors.companyName = `Use at most ${MAX_TEXT} characters`;
  if (!companyAddress) errors.companyAddress = "Enter your company address";
  else if (companyAddress.length > MAX_TEXT) errors.companyAddress = `Use at most ${MAX_TEXT} characters`;
  if (!isTeamSize(teamSize)) errors.teamSize = "Choose your team size";

  if (Object.keys(errors).length > 0 || !isTeamSize(teamSize)) return { ok: false, errors };
  return { ok: true, data: { companyName, companyAddress, teamSize } };
}

export const MAX_NAME = 100;
export type Profile = Company & { name: string | null };

// /settings: the user's own name (optional) plus the same company details
// as sign-up.
export function parseProfile(body: unknown): Parsed<Profile> {
  const company = parseCompany(body);
  const raw = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";

  const errors: FieldErrors = company.ok ? {} : { ...company.errors };
  if (name.length > MAX_NAME) errors.name = `Use at most ${MAX_NAME} characters`;

  if (!company.ok || Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { ...company.data, name: name || null } };
}

export function parseSignUp(body: unknown): Parsed<SignUpInput> {
  const company = parseCompany(body);
  const { text, password } = fields(body);
  const email = normalizeEmail(text("email"));

  const errors: FieldErrors = company.ok ? {} : { ...company.errors };
  if (!EMAIL.test(email) || email.length > MAX_EMAIL) errors.email = "Enter a valid email address";
  if (password.length < MIN_PASSWORD) errors.password = `Use at least ${MIN_PASSWORD} characters`;
  else if (password.length > MAX_PASSWORD) errors.password = `Use at most ${MAX_PASSWORD} characters`;

  if (!company.ok || Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { ...company.data, email, password } };
}

export function parsePlan(body: unknown): Parsed<PlanId> {
  const plan = fields(body).text("plan");
  return isPlan(plan) ? { ok: true, data: plan } : { ok: false, errors: { plan: "Choose a plan" } };
}
