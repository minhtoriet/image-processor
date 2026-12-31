import { db } from "../../lib/prisma.ts";
import { hashPassword } from "../hash.ts";
import type { RegisterUserDto } from "./user.schema.ts";

export class UserServiceError extends Error {
    constructor(message: string, public statusCode: 400 | 500) {
        super(message);
    }
}

export async function createUser(input: RegisterUserDto) {
    const { password, ...rest } = input;
    const hash = await hashPassword(password);

    const user = await db.orm.public.User.create({ ...rest, password: hash });
    return user;
}

export async function findUserByEmail(email: string) {
    return db.orm.public.User.where({email}).first();
}

export async function findUserById(id: string) {
    return db.orm.public.User.where({id}).select('id','email','createdAt').first();
}