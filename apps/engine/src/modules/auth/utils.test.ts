import { expect, it } from "vitest";
import { parseSessionCredentials } from "./utils";

it("normalizes OTP fields and preserves Google credentials", () => {
  expect(parseSessionCredentials({ email: " a@example.com ", token: " 123456 " })).toEqual({
    email: "a@example.com",
    token: "123456",
  });
  const google = { credential: "id-token", nonce: "nonce" };
  expect(parseSessionCredentials(google)).toEqual(google);
});

it.each([null, { email: "a@example.com", token: " " }, { credential: "id-token" }])(
  "rejects incomplete credentials",
  (body) => {
    expect(() => parseSessionCredentials(body)).toThrow(expect.objectContaining({ status: 400 }));
  },
);
