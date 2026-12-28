import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { z } from "zod";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { PrismaClient } from "../generated/prisma/client";

const requestedRole = process.argv[2];
if (requestedRole !== "PUBLISHER" && requestedRole !== "ADVERTISER") {
  console.error("Choose PUBLISHER or ADVERTISER.");
  process.exit(1);
}
const role = requestedRole as "PUBLISHER" | "ADVERTISER";

const accountSchema = z.object({
  name: z.string().trim().min(2, "Name must contain at least 2 characters.").max(191),
  email: z.email().trim().toLowerCase(),
  country: z.string().trim().min(2, "Country must contain at least 2 characters.").max(100),
  password: z
    .string()
    .min(8, "Password must contain at least 8 characters.")
    .max(72, "Password cannot exceed 72 characters.")
    .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password cannot exceed 72 bytes."),
  publisherName: z.string().trim().max(191).optional(),
  description: z.string().trim().max(5000).optional(),
}).superRefine((account, context) => {
  if (role !== "PUBLISHER") return;
  if (!account.publisherName || account.publisherName.length < 2) {
    context.addIssue({ code: "custom", path: ["publisherName"], message: "Publisher name must contain at least 2 characters." });
  }
  if (!account.description || account.description.length < 20) {
    context.addIssue({ code: "custom", path: ["description"], message: "Publisher introduction must contain at least 20 characters." });
  }
});

async function readHiddenPassword(prompt: string): Promise<string> {
  stdout.write(prompt);
  let password = "";

  return new Promise((resolve) => {
    if (stdin.isTTY) stdin.setRawMode(true);
    const onData = (key: Buffer) => {
      const character = key.toString();
      if (character === "\u0003") {
        stdin.off("data", onData);
        if (stdin.isTTY) stdin.setRawMode(false);
        stdout.write("\n");
        process.exit(130);
      }
      if (character === "\r" || character === "\n") {
        stdin.off("data", onData);
        if (stdin.isTTY) stdin.setRawMode(false);
        stdout.write("\n");
        resolve(password);
        return;
      }
      if (character === "\u007f" || character === "\b") {
        password = password.slice(0, -1);
        return;
      }
      if (character.length === 1 && character >= " ") password += character;
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const prompt = createInterface({ input: stdin, output: stdout });
  let prisma: PrismaClient | undefined;

  try {
    console.log(`\n======================================`);
    console.log(`       LINKLEDGER ${role} CREATION`);
    console.log("======================================\n");

    const name = await prompt.question("Full name: ");
    const email = await prompt.question("Email: ");
    const country = await prompt.question("Country: ");
    const publisherName = role === "PUBLISHER"
      ? await prompt.question("Public publisher name: ")
      : undefined;
    const description = role === "PUBLISHER"
      ? await prompt.question("Publisher introduction (at least 20 characters): ")
      : undefined;
    const password = await readHiddenPassword("Password (8-72 characters): ");

    const validation = accountSchema.safeParse({
      name,
      email,
      country,
      password,
      publisherName,
      description,
    });
    if (!validation.success) {
      console.error("\nValidation failed:");
      validation.error.issues.forEach((issue) => console.error(`- ${issue.message}`));
      process.exitCode = 1;
      return;
    }

    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) throw new Error("DATABASE_URL is missing from .env.");
    const parsedUrl = new URL(databaseUrl);
    if (parsedUrl.protocol !== "mysql:") throw new Error("Only MySQL DATABASE_URL is supported.");

    prisma = new PrismaClient({
      adapter: new PrismaMariaDb({
        host: parsedUrl.hostname,
        port: Number(parsedUrl.port || 3306),
        user: decodeURIComponent(parsedUrl.username),
        password: decodeURIComponent(parsedUrl.password),
        database: decodeURIComponent(parsedUrl.pathname.slice(1)),
        connectionLimit: 2,
      }),
    });

    const values = validation.data;
    const existing = await prisma.user.findUnique({
      where: { email: values.email },
      select: { role: true },
    });
    if (existing) {
      throw new Error(
        existing.role === role
          ? `A ${role.toLowerCase()} account with this email already exists.`
          : "This email belongs to another account role. Role conversion is not allowed.",
      );
    }

    const commonData = {
      fullName: values.name,
      email: values.email,
      password: await bcrypt.hash(values.password, 12),
      role,
      status: "ACTIVE" as const,
      country: values.country,
    };
    const account = role === "PUBLISHER"
      ? await prisma.user.create({
          data: {
            ...commonData,
            publisherProfile: {
              create: {
                publisherName: values.publisherName as string,
                country: values.country,
                description: values.description as string,
              },
            },
          },
          select: { id: true, email: true, role: true },
        })
      : await prisma.user.create({
          data: commonData,
          select: { id: true, email: true, role: true },
        });

    console.log(`\n${role} account created successfully.`);
    console.log(`Account ID: ${account.id}`);
    console.log(`Email: ${account.email}`);
    console.log(`Role: ${account.role}`);
    console.log(`\nYou can now log in using this account.`);
  } finally {
    prompt.close();
    await prisma?.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(`\n${role.toLowerCase()} creation failed:`, error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
