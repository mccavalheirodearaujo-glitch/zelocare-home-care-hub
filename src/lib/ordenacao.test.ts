import { describe, expect, test } from "bun:test";
import { combinarPorNome, compararEvolucoes, ordenarPorNome } from "./ordenacao";

describe("Ordenação das listagens", () => {
  test("pacientes, técnicos e seleções usam ordem alfabética brasileira", () => {
    const registros = [{ nome: "Zélia" }, { nome: "Bruno" }, { nome: "Álvaro" }, { nome: "Ana" }];
    expect(ordenarPorNome(registros).map((r) => r.nome)).toEqual(["Álvaro", "Ana", "Bruno", "Zélia"]);
    expect(registros[0]?.nome).toBe("Zélia");
  });
  test("novos cadastros e edições remotas reposicionam registros sem duplicar ou perder locais", () => {
    const locais = [{ id: "1", nome: "Zélia" }, { id: "2", nome: "Carlos" }];
    const remotos = [{ id: "1", nome: "Ana" }, { id: "3", nome: "Bruno" }];
    expect(combinarPorNome(locais, remotos)).toEqual([
      { id: "1", nome: "Ana" }, { id: "3", nome: "Bruno" }, { id: "2", nome: "Carlos" },
    ]);
  });
  test("listas vazias não recebem registros de demonstração", () => {
    expect(combinarPorNome([], [])).toEqual([]);
    expect(ordenarPorNome([])).toEqual([]);
  });
  test("histórico usa data do atendimento decrescente e desempata pelo registro mais recente", () => {
    const registros = [
      { data: "30/09/2026", criadaEm: 9 },
      { data: "02/10/2026", criadaEm: 1 },
      { data: "02/10/2026", criadaEm: 3 },
    ];
    expect(registros.sort(compararEvolucoes).map((r) => r.criadaEm)).toEqual([3, 1, 9]);
  });
});