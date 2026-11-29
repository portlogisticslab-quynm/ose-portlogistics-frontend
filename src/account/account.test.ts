import { describe, expect, it } from "vitest";
import { ApiError } from "../lib/api";
import { errorText, safeNext } from "./helpers";

describe("account page helpers", () => {
  it("only redirects to https *.ose.vn after login", () => {
    expect(safeNext("https://scdp.ose.vn/?tab=1")).toBe("https://scdp.ose.vn/?tab=1");
    expect(safeNext("https://ose.vn/")).toBe("https://ose.vn/");
    expect(safeNext("https://evil.example/ose.vn")).toBeNull();
    expect(safeNext("https://scdp.ose.vn.evil.example/")).toBeNull();
    expect(safeNext("http://scdp.ose.vn/")).toBeNull();
    expect(safeNext("javascript:alert(1)")).toBeNull();
    expect(safeNext(null)).toBeNull();
  });
  it("shows the server message of structured errors", () => {
    expect(errorText(new ApiError(403, "x", { code: "EMAIL_NOT_VERIFIED", message: "Email chưa xác nhận" }))).toBe("Email chưa xác nhận");
    expect(errorText(new ApiError(401, "Sai email hoặc mật khẩu"))).toBe("Sai email hoặc mật khẩu");
  });
});
