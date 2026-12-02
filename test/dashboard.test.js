import { describe, it, expect } from "vitest";
import {
  getGreeting,
  summarizePending,
  getQuickLinks,
} from "src/utils/dashboard";

describe("getGreeting", () => {
  it("changes with the time of the day", () => {
    const at = (hour) => new Date(2026, 11, 1, hour);

    expect(getGreeting({ nom_usuario: "Ana" }, at(8))).toBe("Buenos días, Ana");
    expect(getGreeting({ nom_usuario: "Ana" }, at(15))).toBe("Buenas tardes, Ana");
    expect(getGreeting({ nom_usuario: "Ana" }, at(21))).toBe("Buenas noches, Ana");
  });

  it("uses only the first name", () => {
    const date = new Date(2026, 11, 1, 8);
    expect(getGreeting({ nom_usuario: "Ana María" }, date)).toBe(
      "Buenos días, Ana"
    );
  });

  it("greets without a name when the user has none", () => {
    const date = new Date(2026, 11, 1, 8);
    expect(getGreeting({}, date)).toBe("Buenos días");
    expect(getGreeting(null, date)).toBe("Buenos días");
  });
});

describe("summarizePending", () => {
  it("is all zeros without boletas", () => {
    expect(summarizePending([])).toEqual({ count: 0, total: 0, inValidation: 0 });
    expect(summarizePending(undefined)).toEqual({
      count: 0,
      total: 0,
      inValidation: 0,
    });
  });

  it("adds what is still to pay on each boleta", () => {
    const boletas = [
      { monto_facturado: "25.50", monto_cancelado: null },
      { monto_facturado: "30.00", monto_cancelado: "10.10" },
    ];

    expect(summarizePending(boletas)).toEqual({
      count: 2,
      total: 45.4,
      inValidation: 0,
    });
  });

  it("counts the boletas whose payment is being validated", () => {
    const boletas = [
      { monto_facturado: 20, bProcessValidation: true },
      { monto_facturado: 20, bProcessValidation: false },
      { monto_facturado: 20 },
    ];

    expect(summarizePending(boletas).inValidation).toBe(1);
  });
});

describe("getQuickLinks", () => {
  const menu = [
    { icon: "dashboard", label: "Dashboard", route: "/dashboard" },
    { icon: "file_copy", label: "Boletas", route: "/boletas" },
    { icon: "person", label: "Mi perfil", route: "/perfil" },
    { icon: "power_settings_new", label: "Cerrar sesión" },
  ];

  it("keeps the menu pages and drops the dashboard and the logout", () => {
    expect(getQuickLinks(menu).map((link) => link.label)).toEqual([
      "Boletas",
      "Mi perfil",
    ]);
  });

  it("is empty without a menu", () => {
    expect(getQuickLinks(undefined)).toEqual([]);
  });
});
