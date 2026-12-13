import { connection } from "next/server";
import { auth } from "@/auth";
import { SiteHeader } from "@/components/SiteHeader";

// SiteHeader for pages signed-in users can see (like /pricing). Reading the
// session makes it dynamic, so render it inside
// <Suspense fallback={<SiteHeader />}>: the page stays prerendered, signed-out
// visitors see no change, and signed-in ones get the Dashboard button streamed in.
//
// connection() first: Auth.js uses crypto.getRandomValues() while reading the
// session, which Cache Components refuses during prerendering.
export async function SessionSiteHeader() {
  await connection();
  const session = await auth();
  return <SiteHeader signedIn={Boolean(session?.user?.id)} />;
}
