import { describe, it, expect } from "vitest";
import {
  getGreeting,
  summarizePending,
  summarizeAllPending,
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

describe("summarizeAllPending", () => {
  it("is all zeros without data", () => {
    const empty = { users: 0, count: 0, total: 0 };
    expect(summarizeAllPending(undefined)).toEqual(empty);
    expect(summarizeAllPending({ data_agrupada: { usuarios: {} } })).toEqual(empty);
    expect(summarizeAllPending({ data_agrupada: { usuarios: [] } })).toEqual(empty);
  });

  // The backend sends the users as an object keyed by user code, not as a list
  it("adds the users, their boletas and what they owe", () => {
    const response = {
      data_agrupada: {
        usuarios: {
          U001: { cantidad_boletas: 2, total_pendiente: "45.40" },
          U002: { cantidad_boletas: 1, total_pendiente: "10.10" },
        },
      },
    };

    expect(summarizeAllPending(response)).toEqual({
      users: 2,
      count: 3,
      total: 55.5,
    });
  });
});
