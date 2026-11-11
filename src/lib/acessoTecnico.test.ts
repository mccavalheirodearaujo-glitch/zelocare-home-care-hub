import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { identificarTecnico, podeRegistrarAtendimento, podeConsultarEvolucaoPropria, podeAlterarEvolucaoComoTecnico } from "./acessoTecnico";

const identidade = { uid: "conta-a", tecnicoId: "tecnico-a" };

describe("Limites do ambiente dos técnicos (contratos locais, não regras publicadas)", () => {
  it("associa o técnico somente quando conta, papel, cadastro e UID correspondem", () => {
    assert.deepEqual(identificarTecnico("conta-a", { papel: "tecnico", tecnicoId: "tecnico-a" }, { id: "tecnico-a", authUid: "conta-a" }), identidade);
    assert.equal(identificarTecnico("conta-a", { papel: "tecnico", tecnicoId: "tecnico-a" }, { id: "tecnico-a", authUid: "conta-b" }), undefined);
    assert.equal(identificarTecnico("conta-a", { papel: "gestora", tecnicoId: "tecnico-a" }, { id: "tecnico-a", authUid: "conta-a" }), undefined);
    assert.equal(identificarTecnico("conta-a", { papel: "tecnico", tecnicoId: "tecnico-b" }, { id: "tecnico-a", authUid: "conta-a" }), undefined);
    assert.equal(identificarTecnico("conta-a", { papel: "tecnico", tecnicoId: "tecnico-a" }, { id: "tecnico-a" }), undefined);
  });
  it("autoriza novo atendimento apenas ao paciente vinculado ao próprio técnico", () => {
    const vinculos = [{ tecnicoId: "tecnico-a", pacienteId: "paciente-a" }, { tecnicoId: "tecnico-b", pacienteId: "paciente-b" }];
    assert.equal(podeRegistrarAtendimento(identidade, "paciente-a", vinculos), true);
    assert.equal(podeRegistrarAtendimento(identidade, "paciente-b", vinculos), false);
    assert.equal(podeRegistrarAtendimento(identidade, "paciente-a", []), false);
  });
  it("exibe somente evoluções próprias e rejeita divergência de autor", () => {
    assert.equal(podeConsultarEvolucaoPropria(identidade, { tecnicoId: "tecnico-a", autorUid: "conta-a" }), true);
    assert.equal(podeConsultarEvolucaoPropria(identidade, { tecnicoId: "tecnico-b", autorUid: "conta-b" }), false);
    assert.equal(podeConsultarEvolucaoPropria(identidade, { tecnicoId: "tecnico-a", autorUid: "conta-b" }), false);
    assert.equal(podeConsultarEvolucaoPropria(identidade, { tecnicoId: "tecnico-a" }), true);
  });
  it("não permite alteração de evolução Concluída pelo técnico", () => {
    assert.equal(podeAlterarEvolucaoComoTecnico(identidade, { tecnicoId: "tecnico-a", status: "Aberta" }), true);
    assert.equal(podeAlterarEvolucaoComoTecnico(identidade, { tecnicoId: "tecnico-a", status: "Concluída" }), false);
    assert.equal(podeAlterarEvolucaoComoTecnico(identidade, { tecnicoId: "tecnico-b", status: "Aberta" }), false);
  });
});