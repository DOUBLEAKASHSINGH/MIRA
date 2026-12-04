import { cookies } from "next/headers";
import { auth } from "@/lib/auth/auth";
import { getOrCreateCart } from "@/services/cart.service";

export const CART_COOKIE_NAME = "mira_cart_session";

export async function resolveRequestCart(createIfMissing = true) {
  const session = await auth();
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(CART_COOKIE_NAME)?.value || null;

  if (session?.user?.id) {
    const cart = await getOrCreateCart({ userId: session.user.id });
    return { cart, newGuestToken: null, userId: session.user.id };
  }

  if (sessionToken) {
    const cart = await getOrCreateCart({ sessionToken });
    return { cart, newGuestToken: null, userId: null };
  }

  if (!createIfMissing) {
    return { cart: null, newGuestToken: null, userId: null };
  }

  const cart = await getOrCreateCart({});
  return { cart, newGuestToken: cart.sessionToken, userId: null };
}

export function attachCartCookieIfNeeded(
  response: Response,
  newGuestToken: string | null
) {
  if (!newGuestToken) return response;
  const maxAge = 60 * 60 * 24 * 30;
  response.headers.append(
    "Set-Cookie",
    `${CART_COOKIE_NAME}=${newGuestToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`
  );
  return response;
}
