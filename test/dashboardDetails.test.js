import { describe, expect, it } from "vitest";
import {
  getInvoiceList,
  getPlatformList,
  getPendingUsers,
  getLatestPaid,
  getUniquePlatforms,
  getPaidAmount,
} from "src/utils/dashboard";

describe("dashboard response handling", () => {
  it("recognizes the invoice API's explicit empty response", () => {
    expect(getInvoiceList({ ok: false, sMessage: "No se encontraron boletas", data: [] })).toEqual([]);
    expect(getInvoiceList({ ok: true, data: [{ id: 1, monto_facturado: 20 }] })).toEqual([{ id: 1, monto_facturado: 20 }]);
  });

  it("does not mistake an API failure or invalid response for no invoices", () => {
    expect(() => getInvoiceList({ ok: false, sMessage: "Sin permisos", data: [] })).toThrow();
    expect(() => getInvoiceList({ ok: true, data: {} })).toThrow();
    expect(() => getInvoiceList({ ok: true, data: [{ monto_facturado: "bad" }] })).toThrow();
    expect(() => getInvoiceList({ ok: true, data: [{ monto_facturado: null }] })).toThrow();
  });

  it("accepts the admin object and the explicit empty response", () => {
    const users = { A: { nombre_usuario: "Ana", cantidad_boletas: 1, total_pendiente: "20.00" }, B: { nombre_usuario: "Luis", cantidad_boletas: 2, total_pendiente: "30.00" } };
    expect(getPendingUsers({ ok: true, data_agrupada: { usuarios: users } })).toEqual(Object.values(users));
    expect(getPendingUsers({ ok: false, sMessage: "No se encontraron boletas pendientes", data_agrupada: { usuarios: [] } })).toEqual([]);
    expect(() => getPendingUsers({ ok: false, sMessage: "No tiene permisos", data_agrupada: { usuarios: [] } })).toThrow();
    expect(() => getPendingUsers({ ok: true, data_agrupada: { usuarios: "bad" } })).toThrow();
    expect(() => getPendingUsers({ ok: true, data_agrupada: { usuarios: { A: { cantidad_boletas: 1, total_pendiente: "bad" } } } })).toThrow();
    expect(() => getPendingUsers({ ok: true, data_agrupada: { usuarios: { A: { cantidad_boletas: null, total_pendiente: "10" } } } })).toThrow();
  });

  it("validates platform responses instead of presenting an error as an empty list", () => {
    expect(getPlatformList({ ok: true, data: [{ desc_plataforma: "Netflix" }] })).toHaveLength(1);
    expect(() => getPlatformList({ ok: false, data: [] })).toThrow();
    expect(() => getPlatformList({ ok: true, data: {} })).toThrow();
    expect(() => getPlatformList({ ok: true, data: [null] })).toThrow();
  });
});

describe("dashboard platforms", () => {
  it("counts each platform once even if several options refer to it", () => {
    expect(getUniquePlatforms([
      { cod_plataforma: "NET", desc_plataforma: "Netflix" },
      { cod_plataforma: "NET", desc_plataforma: "Netflix" },
      { cod_plataforma: "DIS", desc_plataforma: "Disney" },
    ])).toHaveLength(2);
  });
});

describe("last paid invoice", () => {
  it("finds the most recently paid invoice regardless of response order", () => {
    const invoices = [
      { id: 1, fecha_cancelado: "2026-01-02" },
      { id: 2, fecha_cancelado: "2026-02-10" },
      { id: 3, fecha_cancelado: null },
    ];
    expect(getLatestPaid(invoices).id).toBe(2);
    expect(invoices.map(({ id }) => id)).toEqual([1, 2, 3]);
  });

  it("returns null when the payment date is missing or invalid", () => {
    expect(getLatestPaid([{ fecha_cancelado: "invalid" }, { fecha_cancelado: null }])).toBeNull();
    expect(getLatestPaid([])).toBeNull();
  });

  it("does not present a missing paid amount as zero", () => {
    expect(getPaidAmount({ monto_cancelado: null })).toBeNull();
    expect(getPaidAmount({})).toBeNull();
    expect(getPaidAmount({ monto_cancelado: "0" })).toBe(0);
    expect(getPaidAmount({ monto_cancelado: "25.50" })).toBe(25.5);
  });
});
