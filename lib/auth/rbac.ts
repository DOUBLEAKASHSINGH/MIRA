import { redirect } from "next/navigation";
import type { UserRole } from "@prisma/client";
import { auth } from "./auth";
import { apiError } from "@/lib/api/response";

export const ADMIN_ROLES: UserRole[] = ["ADMIN", "CATALOGUE_MANAGER", "FULFILMENT_STAFF"];
export const CATALOGUE_ROLES: UserRole[] = ["ADMIN", "CATALOGUE_MANAGER"];

export async function requirePageUser() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth/login");
  }
  return session.user;
}

export async function requirePageAdmin(allowedRoles: UserRole[] = ADMIN_ROLES) {
  const session = await auth();
  if (!session?.user?.id || !allowedRoles.includes(session.user.role)) {
    redirect("/auth/admin-login");
  }
  return session.user;
}

export async function requireApiUser() {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      user: null,
      errorResponse: apiError("UNAUTHORIZED", "Authentication required.", 401),
    };
  }
  return { user: session.user, errorResponse: null };
}

export async function requireApiAdmin(allowedRoles: UserRole[] = ADMIN_ROLES) {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      user: null,
      errorResponse: apiError("UNAUTHORIZED", "Admin authentication required.", 401),
    };
  }
  if (!allowedRoles.includes(session.user.role)) {
    return {
      user: null,
      errorResponse: apiError("FORBIDDEN", "Insufficient administrative permissions.", 403),
    };
  }
  return { user: session.user, errorResponse: null };
}
