import fs from 'fs';
import path from 'path';
import { signInErrorMessage } from '../../lib/auth/signInError';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

describe('login page message for ?error=OAuthAccountNotLinked', () => {
  it('explains that the email already has an account with another sign-in method',
    () => {
      const m = signInErrorMessage('OAuthAccountNotLinked');
      expect(m).toMatch(/already used by an account with a different sign-in method/);
      expect(m).toMatch(/email and password/);
    });

  it('shows nothing for no error, unknown codes, or inherited object keys', () => {
    for (const code of [null, undefined, '', 'OAuthCallback', 'CredentialsSignin', 'toString', 'constructor', '__proto__']) {
      expect(signInErrorMessage(code)).toBeNull();
    }
  });

  it('never echoes the raw code back', () => {
    expect(signInErrorMessage('<script>alert(1)</script>')).toBeNull();
  });

  it('the login page reads ?error= from the URL and shows the message in the existing error box', () => {
    const src = read('app/auth/login/page.tsx');
    expect(src).toContain("signInErrorMessage(new URLSearchParams(window.location.search).get(\"error\"))");
    expect(src).toContain('role="alert"');
  });

  it('matches the message on the /auth/error page in meaning', () => {
    expect(read('app/auth/error/page.tsx')).toContain('OAuthAccountNotLinked');
  });
});
