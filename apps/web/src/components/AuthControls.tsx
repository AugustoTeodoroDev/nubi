"use client";

import { useUser, SignInButton } from "@clerk/nextjs";
import { Button } from "./ui/button";
import ProfileButton from "./ProfileButton";

export default function AuthControls() {
  const { isLoaded, isSignedIn } = useUser();

  if (!isLoaded) {
    return <div className="size-10 rounded-full bg-muted animate-pulse" />;
  }

  if (!isSignedIn) {
    return (
      <SignInButton mode="modal">
        <Button variant="outline">Login</Button>
      </SignInButton>
    );
  }

  return <ProfileButton />;
}
