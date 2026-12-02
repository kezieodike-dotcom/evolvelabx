const googleMessages = new Map([
  ['cancelled', 'Google sign-in was cancelled. You can try again or continue with email.'],
  ['expired', 'That Google sign-in link expired. Start again.'],
  ['existing', 'You already have an Evolve account. Sign in with your password, then connect Google in Account settings.'],
  ['mismatch', 'Choose the Google account that matches your Evolve sign-in email.'],
  ['register', 'To create an account with Google, choose Start a software project.'],
  ['unavailable', 'Google sign-in is unavailable right now. Try again or continue with email.'],
  ['verifyEmail', 'Verify your address by email first. Then you can connect Google in Account settings.'],
]);

export function googleSignInMessage(status: string | null) {
  return status ? googleMessages.get(status) : undefined;
}

export function GoogleSignIn({ startProject = false }: { startProject?: boolean }) {
  const href = startProject ? '/api/portal/auth/google?return=start' : '/api/portal/auth/google';
  return <a className="portal-button secondary full" href={href}>Continue with Google</a>;
}
