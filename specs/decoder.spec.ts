import Decoder from '../lib/decoder';
import Verifier from '../lib/verifier';
import * as Errors from '../lib/errors';

import { key, generate } from './test-helper';

const decoder = new Decoder(key);

describe('Decoder', () => {
  describe('#decodeAndVerify', () => {
    describe('invalid formats', () => {
      describe('structure invalid', () => {
        const inputs = [123, {}, [], '', 'foo', 'header.'];

        inputs.forEach((input) => {
          it(`throws InvalidStructure error for the input "${input}"`, () => {
            expect(() => {
              // @ts-ignore-next-line
              decoder.decodeAndVerify(input);
            }).toThrow(new Errors.InvalidStructure());
          });
        });
      });

      it('throws InvalidHeader if the header cannot be parsed', () => {
        const token = 'eyJhbGciOiJmLCJ0eXAiOiJKV1QifQ.eyJmb28iOiJiYXIifQ.';

        expect(() => {
          decoder.decodeAndVerify(token);
        }).toThrow(new Errors.InvalidHeader());
      });

      it('throws InvalidBody if the body cannot be parsed', () => {
        const token = 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJmb28iOiAiYmF9.';

        expect(() => {
          decoder.decodeAndVerify(token);
        }).toThrow(new Errors.InvalidBody());
      });

      it('throws AlgorithmMissing if "alg" is missing from the header', () => {
        const token = 'eyJ0eXAiOiJKV1QifQ.eyJmb28iOiJiYXIifQ.';

        expect(() => {
          decoder.decodeAndVerify(token);
        }).toThrow(new Errors.AlgorithmMissing());
      });

      it('throws AlgorithmNotSupported if "alg" is not supported', () => {
        const token = 'eyJhbGciOiJmb28iLCJ0eXAiOiJKV1QifQ.eyJmb28iOiJiYXIifQ.';

        expect(() => {
          decoder.decodeAndVerify(token);
        }).toThrow(new Errors.AlgorithmNotSupported());
      });
    });

    describe('verifying signature', () => {
      const body = { foo: 'bar' };
      const token = generate(body);

      it('verifies the signature successfully', () => {
        const actual = decoder.decodeAndVerify(token);

        expect(actual).toEqual(body);
      });

      it('throws if signature is invalid', () => {
        expect(() => {
          decoder.decodeAndVerify(token + 'XYZ');
        }).toThrow(new Errors.SignatureInvalid());
      });

      it('validates claims', () => {
        const spy = jest.spyOn(Verifier, 'verifyAll');

        decoder.decodeAndVerify(token);

        expect(spy).toHaveBeenCalledTimes(1);
      });
    });

    describe('unsigned tokens', () => {
      const token = 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJmb28iOiJiYXIifQ.';

      it('throws SignatureInvalid if a key is given', () => {
        expect(() => {
          decoder.decodeAndVerify(token);
        }).toThrow(new Errors.SignatureInvalid());
      });

      it('throws SignatureInvalid if a key is given and the token has a signature', () => {
        expect(() => {
          decoder.decodeAndVerify(`${token}abc`);
        }).toThrow(new Errors.SignatureInvalid());
      });

      it('returns the body if the key is null', () => {
        const keyless = new Decoder(null);

        expect(keyless.decodeAndVerify(token)).toEqual({ foo: 'bar' });
      });

      it('throws SignatureInvalid if the key is null and the token is signed', () => {
        const keyless = new Decoder(null);

        expect(() => {
          keyless.decodeAndVerify(generate({ foo: 'bar' }));
        }).toThrow(new Errors.SignatureInvalid());
      });
    });

    describe('with generic types', () => {
      type TestBodyType = Record<string, number>;

      const typedDecoder = new Decoder<TestBodyType>(key);
      const body = { number: 42 };
      const token = generate(body);

      it('accepts the generic type and returns the body', () => {
        const actual = typedDecoder.decodeAndVerify(token);

        expect(actual).toEqual(body);
      });
    });

    describe('with urlBase64 parse', () => {
      type TestBodyType = Record<string, any>;

      const body = {
        code: 1,
        message: 'OK',
        name: 'JohnDoe',
        data: {
          avatar:
            'https:/test-spec-1.com/avatarImage/ABC123-45ED-678FG.png?image/crop/50x50&params=1',
        },
      };
      const typedDecoder = new Decoder<TestBodyType>(key);
      const token = generate(body);

      it('returns the correct object containing URL-encoded data', () => {
        const actual = typedDecoder.decodeAndVerify(token);

        expect(actual).toEqual(body);
      });
    });
    
  });
});
