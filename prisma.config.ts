import "dotenv/config";
import { definePrismaConfig } from "prisma/config";
import { defineConfig, postgres17, postgresDriver, prisma7Schema } from "@prisma/orm-postgres/config";

export default definePrismaConfig({
  orm: defineConfig({
    contract: prisma7Schema("prisma/schema.prisma", {
      requiredCapabilities: [...postgres17, ...postgresDriver],
    }),
    output: "src/prisma",
    db: { connection: process.env["DATABASE_URL"] },
  }),
});