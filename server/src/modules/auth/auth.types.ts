export interface GoogleTokenPayload {
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
  picture?: string;
  hd?: string;
  nonce?: string;
}

export interface GoogleAuthStateCookie {
  state: string;
  nonce: string;
}

export interface AuthSuccessResult {
  accessToken: string;
  refreshToken: string;
  redirectUrl: string;
}
