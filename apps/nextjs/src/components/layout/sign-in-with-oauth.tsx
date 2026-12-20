import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { signIn } from "@acme/auth";
import { eq } from "@acme/db";
import { db } from "@acme/db/client";
import { Session, User } from "@acme/db/schema";
import { Button } from "@acme/ui/button";

import GithubIcon from "../icons/github";
import GoogleIcon from "../icons/google";

const OFFLINE_EMAIL = "local@localhost";

// Offline sign-in for local development without OAuth (AUTH_DEV_LOGIN=true).
// Creates a local user and a database session, like Auth.js does after OAuth.
async function signInOffline() {
  "use server";
  if (process.env.AUTH_DEV_LOGIN !== "true") return;

  let user = await db.query.User.findFirst({
    where: eq(User.email, OFFLINE_EMAIL),
  });
  if (!user) {
    [user] = await db
      .insert(User)
      .values({ name: "Local User", email: OFFLINE_EMAIL })
      .returning();
  }

  const sessionToken = randomUUID();
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await db.insert(Session).values({ sessionToken, userId: user!.id, expires });

  cookies().set("authjs.session-token", sessionToken, {
    expires,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  redirect("/");
}

export default function SignInWithOauth() {
  return (
    <form className="flex flex-col gap-2">
      <Button
        formAction={async () => {
          "use server";
          await signIn("google");
        }}
      >
        <GoogleIcon className="mr-2 h-4 w-4" />
        Sign In with Google
      </Button>

      <Button
        formAction={async () => {
          "use server";
          await signIn("github");
        }}
      >
        <GithubIcon className="mr-2 h-4 w-4" />
        Sign In with Github
      </Button>

      {process.env.AUTH_DEV_LOGIN === "true" && (
        <Button variant="outline" formAction={signInOffline}>
          Sign In (offline)
        </Button>
      )}
    </form>
  );
}
