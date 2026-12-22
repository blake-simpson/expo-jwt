# expo-jwt [![CI](https://github.com/blake-simpson/expo-jwt/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/blake-simpson/expo-jwt/actions/workflows/ci.yml)

A library for encoding or decoding JSON Web Tokens (JWT) in an Expo based React
Native project.

In an Expo project the JavaScript environment is not node.js so specific objects
such as `Stream` are not available, rendering many of the popular node-based JWT
libraries on NPM unusable with Expo.

Additionally unless the Expo project is "ejected" there is no access to the
iOS/Android native code as other React Native specific JWT libraries have done.

This library implements HMAC-SHA signing for JWT by using Crypto.JS in pure
JavaScript so it can be used inside of an Expo project.

## Supported Algorithms

| HS256 | HS384 | HS512 | RS256 | RS384 | RS512 | ES256 | ES384 | ES512 |
|-------|-------|-------|-------|-------|-------|-------|-------|-------|
| Yes   | Yes   | Yes   | No    | No    | No    | No    | No    | No    |

## Supported Claims

| exp | nbf | iat | sub | iss | aud | jti |
|-----|-----|-----|-----|-----|-----|-----|
| Yes | Yes | Yes | Yes | Yes | Yes | No  |

## Installation

```bash
npm install --save expo-jwt
```

## Usage

### Encode

```js
import JWT, { SupportedAlgorithms } from 'expo-jwt';

const key = 'shh';

JWT.encode({ foo: 'bar' }, key);
// => eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJmb28iOiJiYXIifQ.YVoZ0LkWCMCnwEf7Nju2SJt_9mseJP1Q3RvCz4frGwM

JWT.encode({ foo: 'bar' }, key, { algorithm: SupportedAlgorithms.HS512 });
// => eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9.eyJmb28iOiJiYXIifQ.Kyojwz8Z5SckLbMU-EImuzHEjjg_1apSOLz_tsZQj1025OH--qaORzkHUkScScd8-RZnWUdCu0epiaofQZNkBA

JWT.encode({ foo: 'bar' }, key, { algorithm: SupportedAlgorithms.NONE });
// => eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJmb28iOiJiYXIifQ.
```

### Decode

```js
import JWT from 'expo-jwt';

const key = 'shh';
const token =
  'eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9.eyJmb28iOiJiYXIifQ.Kyojwz8Z5SckLbMU-EImuzHEjjg_1apSOLz_tsZQj1025OH--qaORzkHUkScScd8-RZnWUdCu0epiaofQZNkBA';

JWT.decode(token, key);
// => { foo: 'bar' }
```

The key has to match the token's algorithm, or `decode` throws
`Invalid token signature`:

- A token signed with `HS256`, `HS384` or `HS512` needs the key it was signed
  with.
- A token with `alg: none` has no signature, so it needs `null` as the key.

```js
JWT.decode(unsignedToken, null);
// => { foo: 'bar' }
```

Anyone can write an `alg: none` token, so do not trust what is in one.

### Errors

`encode` and `decode` throw an error when something is wrong. Each one has its
own class, so you can check which one you got:

```js
import JWT, { TokenExpired } from 'expo-jwt';

try {
  JWT.decode(token, key);
} catch (error) {
  if (error instanceof TokenExpired) {
    // Ask the user to sign in again
  }
}
```

| Error                   | Thrown when                                              |
|-------------------------|----------------------------------------------------------|
| `InvalidStructure`      | The token has no header or no body                       |
| `InvalidHeader`         | The header can't be read                                 |
| `InvalidBody`           | The body can't be read                                   |
| `AlgorithmMissing`      | The header has no `alg`                                  |
| `AlgorithmNotSupported` | The algorithm isn't supported, in `encode` or `decode`   |
| `SignatureInvalid`      | The signature is wrong, or the key doesn't fit the token |
| `TokenExpired`          | `exp` is in the past                                     |
| `ImmatureSignature`     | `nbf` is in the future                                   |
| `IssuedAtInvalid`       | `iat` is in the future                                   |
| `InvalidSubject`        | `sub` isn't the one you passed to `decode`               |
| `InvalidIssuer`         | `iss` isn't the one you passed to `decode`               |
| `InvalidAudience`       | `aud` isn't the one you passed to `decode`               |

The checks on `exp`, `nbf` and `iat` allow for [`timeSkew`](#time-skew) if you set
it.

## TypeScript

If you would like to take advantage of a typed `decode` object body, you may pass a generic:

```ts
const foo = JWT.decode(token, key);
// foo.body === any

type MyType = Record<string, number>;
const bar = JWT.decode<MyType>(token, key);
// bar.body === MyType
```

## JWT Claims

The claims `exp`, `nbf`, and `iat` will automatically be verified if the decoded
payload of the JWT contains any of them.

A token with `exp: 0` counts as expired. If a token should never expire, leave
`exp` out.

The `iss`, `sub`, and `aud` claims can be verified by passing in the expected
value to the `decode` options.

```js
// Issuer - iss
JWT.decode(token, key, { iss: 'expected-issuer' });

// Subject - sub
JWT.decode(token, key, { sub: 'expected-subject' });

// Audience - aud
JWT.decode(token, key, { aud: 'expected-audience' });
```

### Time Skew

As mentioned in [issue 7](https://github.com/kartenmacherei/expo-jwt/issues/7)
certain device clocks may be slightly off, causing time based claims to fail. If
you are experiencing this issue you can pass the option `timeSkew` to
`JWT.decode` which will take this into account.

The value of this parameter is the number of seconds that the claim can be
skewed by. Example:

```js
// Allow verification of tokens that include "exp", "nbf", or "iat" claims
// within an additional 30 seconds of the system time.
JWT.decode(token, key, { timeSkew: 30 });
```
