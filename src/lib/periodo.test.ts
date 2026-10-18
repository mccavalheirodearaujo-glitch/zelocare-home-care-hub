import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { dataDoCalendario, dataParaCalendario, filtrarEvolucoesPorPeriodo } from "./ordenacao";

describe("Período das evoluções", () => {
  it("inclui os atendimentos das duas datas limites", () => {
    const registros = ["16/10/2026", "17/10/2026", "18/10/2026", "19/10/2026"].map((data) => ({ data }));
    assert.deepEqual(filtrarEvolucoesPorPeriodo(registros, "17/10/2026", "18/10/2026").map((r) => r.data), ["17/10/2026", "18/10/2026"]);
  });
  it("rejeita intervalo inicial posterior ao final", () => {
    assert.deepEqual(filtrarEvolucoesPorPeriodo([{ data: "17/10/2026" }], "18/10/2026", "17/10/2026"), []);
  });
  it("mantém o formato brasileiro no calendário sem aceitar datas inexistentes", () => {
    assert.equal(dataParaCalendario("17/10/2026"), "2026-10-17");
    assert.equal(dataDoCalendario("2026-10-17"), "17/10/2026");
    assert.equal(dataDoCalendario("2026-02-31"), "");
  });
});