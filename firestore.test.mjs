
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails
} from '@firebase/rules-unit-testing';

import {
  doc,
  collection,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  writeBatch,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';

const ADMIN_UID = 'ujUV7cr9KVZrmt4UFU993UrsUOk2';
const UID = 'uid-tecnico-teste';
const T = 'tecnico-automatizado';
const P1 = 'paciente-automatizado-1';
const P2 = 'paciente-automatizado-2';
const P3 = 'paciente-sem-vinculo';

const COREN = 'RS-123456';

// Dados sintéticos para testar as regras.
// Não representam imagens ou assinaturas reais.

const ASSINATURA = 'data:image/png;base64,AAAA';
const NOVA_ASSINATURA = 'data:image/png;base64,BBBB';
const FOTO = 'data:image/jpeg;base64,AAAA';

let assinaturaAtual = ASSINATURA;

const ambiente = await initializeTestEnvironment({
  projectId: 'demo-zelocare-testes',
  firestore: {
    host: '127.0.0.1',
    port: 8085,
    rules: readFileSync('firestore.rules', 'utf8')
  }
});

let aprovados = 0;
let reprovados = 0;

async function testar(nome, fn) {
  try {
    await fn();
    console.log('PASSOU:', nome);
    aprovados++;
  } catch (e) {
    console.error('FALHOU:', nome, e.message);
    reprovados++;
  }
}

try {
  await ambiente.clearFirestore();

  await ambiente.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();

    await setDoc(doc(db, 'tecnicos', T), {
      nome: 'Técnico Teste',
      authUid: UID,
      coren: COREN
    });

    await setDoc(doc(db, 'tecnicos', 'outro-tecnico'), {
      nome: 'Outro Técnico',
      authUid: 'outro-uid',
      coren: 'RS-654321'
    });

    for (const [id, nome] of [
      [P1, 'Paciente Teste 1'],
      [P2, 'Paciente Teste 2'],
      [P3, 'Paciente Teste 3']
    ]) {
      await setDoc(doc(db, 'pacientes', id), { nome, possuiEvolucoes: id === P1 });
    }

    for (const p of [P1, P2]) {
      await setDoc(doc(db, 'vinculos', T + '_' + p), {
        tecnicoId: T,
        pacienteId: p
      });
    }

    await setDoc(doc(db, 'evolucoes', 'outro'), {
      id: 'outro',
      pacienteId: P1,
      paciente: 'Paciente Teste 1',
      tecnicoId: 'outro-tecnico',
      tecnico: 'Outro',
      autorUid: 'outro-uid',
      data: '04/12/2026',
      turno: 'Manhã',
      descricao: 'Outro registro',
      status: 'Aberta',
      criadaEm: Date.now()
    });
  });

  const admin = ambiente
    .authenticatedContext(ADMIN_UID)
    .firestore();

  const db = ambiente
    .authenticatedContext(UID, {
      papel: 'tecnico',
      tecnicoId: T
    })
    .firestore();

  const desconhecido = ambiente
    .authenticatedContext('desconhecido')
    .firestore();

  const anonimo = ambiente
    .unauthenticatedContext()
    .firestore();

  const controle = doc(db, 'controleEvolucoes', T);
  const cadastro = doc(db, 'tecnicos', T);

  const ref = id => doc(db, 'evolucoes', id);

  const dados = (
    id,
    p = P1,
    status = 'Aberta',
    extras = {}
  ) => ({
    id,
    pacienteId: p,

    paciente:
      p === P1
        ? 'Paciente Teste 1'
        : p === P2
          ? 'Paciente Teste 2'
          : 'Paciente Teste 3',

    tecnicoId: T,
    tecnico: 'Técnico Teste',
    autorUid: UID,

    data: '04/12/2026',
    turno: 'Manhã',
    descricao: 'Registro de teste',

    status,
    criadaEm: Date.now(),

    registradaEm: serverTimestamp(),
    atualizadaEm: serverTimestamp(),

    concluidaEm:
      status === 'Concluída'
        ? serverTimestamp()
        : null,

    fotos: [],

    assinatura:
      status === 'Concluída'
        ? assinaturaAtual
        : null,

    coren:
      status === 'Concluída'
        ? COREN
        : '',

    ...extras
  });

  function abrir(id, p = P1, extras = {}) {
    const b = writeBatch(db);

    b.set(
      ref(id),
      dados(id, p, 'Aberta', extras)
    );

    b.update(doc(db, 'pacientes', p), { possuiEvolucoes: true });

    b.set(controle, {
      tecnicoId: T,
      evolucaoAbertaId: id
    });

    return b.commit();
  }

  function concluir(id, extras = {}) {
    const b = writeBatch(db);

    b.update(ref(id), {
      status: 'Concluída',
      assinatura: assinaturaAtual,
      coren: COREN,
      atualizadaEm: serverTimestamp(),
      concluidaEm: serverTimestamp(),
      ...extras
    });

    b.update(controle, {
      evolucaoAbertaId: ''
    });

    return b.commit();
  }

  const ok = (n, f) =>
    testar(n, () => assertSucceeds(f()));

  const no = (n, f) =>
    testar(n, () => assertFails(f()));

  // ==========================================
  // PERMISSÕES BÁSICAS
  // ==========================================

  await ok('Admin lista pacientes', () =>
    getDocs(collection(admin, 'pacientes'))
  );

  await ok('Admin lista técnicos', () =>
    getDocs(collection(admin, 'tecnicos'))
  );

  await ok('Técnico lê próprio cadastro', () =>
    getDoc(cadastro)
  );

  await ok('Técnico lista vínculos próprios', () =>
    getDocs(query(
      collection(db, 'vinculos'),
      where('tecnicoId', '==', T)
    ))
  );

  await ok('Técnico lê paciente vinculado', () =>
    getDoc(doc(db, 'pacientes', P1))
  );

  await no('Paciente sem vínculo', () =>
    getDoc(doc(db, 'pacientes', P3))
  );

  await no('Listagem geral pacientes', () =>
    getDocs(collection(db, 'pacientes'))
  );

  await no('Listagem geral técnicos', () =>
    getDocs(collection(db, 'tecnicos'))
  );

  await no('Alterar paciente', () =>
    updateDoc(doc(db, 'pacientes', P1), {
      nome: 'Indevido'
    })
  );

  await no('Criar vínculo', () =>
    setDoc(doc(db, 'vinculos', T + '_' + P3), {
      tecnicoId: T,
      pacienteId: P3
    })
  );

  // ==========================================
  // CADASTRO DA ASSINATURA
  // ==========================================

  await no('Concluir sem assinatura cadastrada', () =>
    setDoc(
      ref('sem-assinatura'),
      dados('sem-assinatura', P1, 'Concluída')
    )
  );

  await no('Assinatura em formato inválido', () =>
    updateDoc(cadastro, {
      assinatura: 'assinatura-invalida'
    })
  );

  await no('Assinatura acima do limite', () =>
    updateDoc(cadastro, {
      assinatura:
        'data:image/png;base64,' +
        'A'.repeat(150004)
    })
  );

  await no('Técnico não pode alterar nome', () =>
    updateDoc(cadastro, {
      nome: 'Nome indevido'
    })
  );

  await no('Técnico não pode alterar COREN', () =>
    updateDoc(cadastro, {
      coren: 'COREN indevido'
    })
  );

  await no('Técnico não pode alterar authUid', () =>
    updateDoc(cadastro, {
      authUid: 'outra-conta'
    })
  );

  await no('Técnico não pode assinar por outro', () =>
    updateDoc(
      doc(db, 'tecnicos', 'outro-tecnico'),
      { assinatura: ASSINATURA }
    )
  );

  await no('Técnico não pode alterar assinatura e CPF juntos', () =>
    updateDoc(cadastro, {
      assinatura: ASSINATURA,
      cpf: '00000000000'
    })
  );

  await ok('Técnico cadastra própria assinatura', () =>
    updateDoc(cadastro, {
      assinatura: ASSINATURA
    })
  );

  await no('Admin não pode substituir assinatura do técnico', () =>
    updateDoc(doc(admin, 'tecnicos', T), {
      assinatura: NOVA_ASSINATURA
    })
  );

  // ==========================================
  // CRIAÇÃO E CONTROLE DE EVOLUÇÕES
  // ==========================================

  await no('Criar sem vínculo', () =>
    abrir('proibida', P3)
  );

  await no('Criar aberta sem controle', () =>
    setDoc(
      ref('sem-controle'),
      dados('sem-controle')
    )
  );

  await ok('Criar evolução com controle', () =>
    abrir('primeira')
  );

  assert.equal(
    (await getDoc(ref('primeira'))).data()?.status,
    'Aberta'
  );

  await ok('Consultar própria evolução', () =>
    getDoc(ref('primeira'))
  );

  await ok('Listar próprias evoluções', () =>
    getDocs(query(
      collection(db, 'evolucoes'),
      where('tecnicoId', '==', T),
      where('autorUid', '==', UID),
      where('pacienteId', '==', P1)
    ))
  );

  await no('Segunda aberta mesmo paciente', () =>
    abrir('segunda')
  );

  await no('Segunda aberta outro paciente', () =>
    abrir('terceira', P2)
  );

  await no('Criar concluída com pendência', () =>
    setDoc(
      ref('direta'),
      dados('direta', P2, 'Concluída')
    )
  );

  await no('Liberar controle sem concluir', () =>
    updateDoc(controle, {
      evolucaoAbertaId: ''
    })
  );

  await no('Excluir controle', () =>
    deleteDoc(controle)
  );

  await no('Alterar autoria', () =>
    updateDoc(ref('primeira'), {
      autorUid: 'outro',
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Alterar data', () =>
    updateDoc(ref('primeira'), {
      data: '01/01/2020',
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Forjar horário', () =>
    updateDoc(ref('primeira'), {
      descricao: 'Teste',
      atualizadaEm: Timestamp.fromMillis(0)
    })
  );

  await no('Alterar evolução alheia', () =>
    updateDoc(ref('outro'), {
      descricao: 'Indevido',
      atualizadaEm: serverTimestamp()
    })
  );

  await ok('Editar aberta', () =>
    updateDoc(ref('primeira'), {
      descricao: 'Atualizada',
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Concluir sem liberar controle', () =>
    updateDoc(ref('primeira'), {
      status: 'Concluída',
      assinatura: assinaturaAtual,
      coren: COREN,
      atualizadaEm: serverTimestamp(),
      concluidaEm: serverTimestamp()
    })
  );

  // ==========================================
  // FOTOS NAS EVOLUÇÕES
  // ==========================================

  await ok('Adicionar uma foto', () =>
    updateDoc(ref('primeira'), {
      fotos: [FOTO],
      atualizadaEm: serverTimestamp()
    })
  );

  await ok('Adicionar três fotos', () =>
    updateDoc(ref('primeira'), {
      fotos: [FOTO, FOTO, FOTO],
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Adicionar quatro fotos', () =>
    updateDoc(ref('primeira'), {
      fotos: [FOTO, FOTO, FOTO, FOTO],
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Foto com formato inválido', () =>
    updateDoc(ref('primeira'), {
      fotos: ['imagem-invalida'],
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Foto com endereço externo', () =>
    updateDoc(ref('primeira'), {
      fotos: ['https://example.com/foto.jpg'],
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Foto acima do limite', () =>
    updateDoc(ref('primeira'), {
      fotos: [
        'data:image/jpeg;base64,' +
        'A'.repeat(180004)
      ],
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Foto com tipo de dado inválido', () =>
    updateDoc(ref('primeira'), {
      fotos: [123],
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Fotos enviadas fora de uma lista', () =>
    updateDoc(ref('primeira'), {
      fotos: FOTO,
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Foto PNG não comprimida em JPEG', () =>
    updateDoc(ref('primeira'), {
      fotos: [ASSINATURA],
      atualizadaEm: serverTimestamp()
    })
  );

  await ok('Foto próxima ao limite permitido', () =>
    updateDoc(ref('primeira'), {
      fotos: [
        'data:image/jpeg;base64,' +
        'A'.repeat(179960)
      ],
      atualizadaEm: serverTimestamp()
    })
  );

  await ok('Remover fotos de evolução aberta', () =>
    updateDoc(ref('primeira'), {
      fotos: [],
      atualizadaEm: serverTimestamp()
    })
  );

  await ok('Restaurar três fotos', () =>
    updateDoc(ref('primeira'), {
      fotos: [FOTO, FOTO, FOTO],
      atualizadaEm: serverTimestamp()
    })
  );

  // ==========================================
  // ADMINISTRAÇÃO COM EVOLUÇÃO PENDENTE
  // ==========================================

  await ok('Admin pode editar dados do técnico', () =>
    updateDoc(doc(admin, 'tecnicos', T), {
      celular: '53999999999'
    })
  );

  await ok('Admin pode atualizar paciente', () =>
    updateDoc(doc(admin, 'pacientes', P1), {
      status: 'Ativo'
    })
  );

  await no('Admin não pode remover vínculo com pendência', () =>
    deleteDoc(doc(admin, 'vinculos', T + '_' + P1))
  );

  await no('Admin não pode excluir técnico com pendência', () =>
    deleteDoc(doc(admin, 'tecnicos', T))
  );

  await no('Admin não pode trocar conta com pendência', () =>
    updateDoc(doc(admin, 'tecnicos', T), {
      authUid: 'outra-conta'
    })
  );

  await no('Admin não pode excluir paciente', () =>
    deleteDoc(doc(admin, 'pacientes', P1))
  );

  await no('Admin não pode liberar controle manualmente', () =>
    updateDoc(doc(admin, 'controleEvolucoes', T), {
      evolucaoAbertaId: ''
    })
  );

  await no('Admin não pode excluir controle', () =>
    deleteDoc(doc(admin, 'controleEvolucoes', T))
  );

  await no('Admin não pode editar evolução do técnico', () =>
    updateDoc(doc(admin, 'evolucoes', 'primeira'), {
      descricao: 'Alteração indevida',
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Admin não pode excluir evolução do técnico', () =>
    deleteDoc(doc(admin, 'evolucoes', 'primeira'))
  );

  // ==========================================
  // CONCLUSÃO E ASSINATURA
  // ==========================================

  await no('Assinar evolução ainda aberta', () =>
    updateDoc(ref('primeira'), {
      assinatura: ASSINATURA,
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Concluir sem assinatura', () =>
    concluir('primeira', {
      assinatura: null
    })
  );

  await no('Concluir com assinatura diferente', () =>
    concluir('primeira', {
      assinatura: NOVA_ASSINATURA
    })
  );

  await no('Concluir com COREN falsificado', () =>
    concluir('primeira', {
      coren: 'COREN FALSO'
    })
  );

  await ok('Concluir e liberar controle', () =>
    concluir('primeira')
  );

  assert.equal(
    (await getDoc(ref('primeira'))).data()?.status,
    'Concluída'
  );

  await testar('Evolução concluída preserva fotos e assinatura', async () => {
    const registro =
      (await getDoc(ref('primeira'))).data();

    assert.equal(registro.status, 'Concluída');
    assert.equal(registro.assinatura, ASSINATURA);
    assert.equal(registro.coren, COREN);
    assert.equal(registro.fotos.length, 3);
  });

  await no('Editar concluída', () =>
    updateDoc(ref('primeira'), {
      descricao: 'Indevido',
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Excluir evolução', () =>
    deleteDoc(ref('primeira'))
  );

  await no('Alterar fotos após conclusão', () =>
    updateDoc(ref('primeira'), {
      fotos: [],
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Alterar assinatura após conclusão', () =>
    updateDoc(ref('primeira'), {
      assinatura: NOVA_ASSINATURA,
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Reabrir evolução concluída', () =>
    updateDoc(ref('primeira'), {
      status: 'Aberta',
      assinatura: null,
      coren: '',
      concluidaEm: null,
      atualizadaEm: serverTimestamp()
    })
  );

  await ok('Técnico substitui própria assinatura', () =>
    updateDoc(cadastro, {
      assinatura: NOVA_ASSINATURA
    })
  );

  assinaturaAtual = NOVA_ASSINATURA;

  await testar('Assinatura antiga permanece preservada', async () => {
    const registro =
      (await getDoc(ref('primeira'))).data();

    assert.equal(
      registro.assinatura,
      ASSINATURA
    );

    assert.equal(
      (await getDoc(cadastro)).data().assinatura,
      NOVA_ASSINATURA
    );
  });

  // ==========================================
  // CONCORRÊNCIA E NOVOS REGISTROS
  // ==========================================

  await testar(
    'Duas aberturas simultâneas: exatamente uma permitida',
    async () => {
      const r = await Promise.allSettled([
        abrir('concorrente-a'),
        abrir('concorrente-b', P2)
      ]);

      assert.equal(
        r.filter(x => x.status === 'fulfilled').length,
        1
      );

      assert.equal(
        r.filter(
          x =>
            x.status === 'rejected' &&
            x.reason?.code === 'permission-denied'
        ).length,
        1
      );

      const id =
        (await getDoc(controle)).data().evolucaoAbertaId;

      assert.equal(
        (await getDoc(ref(id))).data().status,
        'Aberta'
      );

      await concluir(id);
    }
  );

  await ok('Criar diretamente concluída sem pendência', () =>
    setDoc(
      ref('finalizada'),
      dados('finalizada', P1, 'Concluída')
    )
  );

  await testar('Nova evolução utiliza nova assinatura', async () => {
    assert.equal(
      (await getDoc(ref('finalizada'))).data().assinatura,
      NOVA_ASSINATURA
    );
  });

  await no('Criar concluída usando assinatura antiga', () =>
    setDoc(
      ref('assinatura-antiga'),
      dados('assinatura-antiga', P1, 'Concluída', {
        assinatura: ASSINATURA
      })
    )
  );

  await ok('Criar diretamente concluída com três fotos', () =>
    setDoc(
      ref('finalizada-com-fotos'),
      dados('finalizada-com-fotos', P1, 'Concluída', {
        fotos: [FOTO, FOTO, FOTO]
      })
    )
  );

  await no('Usuário desconhecido bloqueado', () =>
    getDoc(doc(desconhecido, 'pacientes', P1))
  );

  await no('Anônimo bloqueado', () =>
    getDoc(doc(anonimo, 'pacientes', P1))
  );

  // ==========================================
  // EVOLUÇÕES ADMINISTRATIVAS
  // ==========================================

  const refAdmin =
    doc(admin, 'evolucoes', 'registro-admin');

  await ok('Admin cria evolução própria', () =>
    setDoc(
      refAdmin,
      dados('registro-admin', P1, 'Aberta', {
        autorUid: ADMIN_UID,
        assinatura: null,
        coren: ''
      })
    )
  );

  await ok('Admin edita evolução própria aberta', () =>
    updateDoc(refAdmin, {
      descricao: 'Registro administrativo atualizado',
      fotos: [FOTO],
      atualizadaEm: serverTimestamp()
    })
  );

  await no('Admin não pode inserir assinatura de terceiro', () =>
    updateDoc(refAdmin, {
      assinatura: ASSINATURA,
      atualizadaEm: serverTimestamp()
    })
  );

  await ok('Admin conclui evolução própria', () =>
    updateDoc(refAdmin, {
      status: 'Concluída',
      atualizadaEm: serverTimestamp(),
      concluidaEm: serverTimestamp()
    })
  );

  await no('Admin não pode editar registro concluído', () =>
    updateDoc(refAdmin, {
      descricao: 'Indevido',
      atualizadaEm: serverTimestamp()
    })
  );

  await ok('Admin consulta todas as evoluções', () =>
    getDocs(collection(admin, 'evolucoes'))
  );

  // ==========================================
  // ADMINISTRAÇÃO SEM PENDÊNCIAS
  // ==========================================

  await ok('Admin pode remover vínculo sem pendência', () =>
    deleteDoc(doc(admin, 'vinculos', T + '_' + P1))
  );

  await no('Técnico perde acesso ao paciente desvinculado', () =>
    getDoc(doc(db, 'pacientes', P1))
  );

  await no('Técnico perde acesso à evolução desvinculada', () =>
    getDoc(ref('primeira'))
  );

  await ok('Admin pode restabelecer vínculo', () =>
    setDoc(doc(admin, 'vinculos', T + '_' + P1), {
      tecnicoId: T,
      pacienteId: P1
    })
  );

  await ok('Técnico recupera acesso após novo vínculo', () =>
    getDoc(doc(db, 'pacientes', P1))
  );

  await ok('Admin pode cadastrar paciente', () =>
    setDoc(doc(admin, 'pacientes', 'novo-paciente'), {
      nome: 'Novo Paciente',
      possuiEvolucoes: false,
      status: 'Ativo'
    })
  );

  await ok('Admin exclui paciente sem histórico', () =>
    deleteDoc(doc(admin, 'pacientes', 'novo-paciente'))
  );
  await no('Admin não exclui paciente com histórico concluído', () =>
    deleteDoc(doc(admin, 'pacientes', P1))
  );
  await no('Admin não remove proteção de histórico', () =>
    updateDoc(doc(admin, 'pacientes', P1), { possuiEvolucoes: false })
  );
  await no('Técnico não exclui paciente', () =>
    deleteDoc(doc(db, 'pacientes', P2))
  );
  await no('Criar evolução sem proteger paciente', () =>
    setDoc(doc(admin, 'evolucoes', 'sem-protecao'), dados('sem-protecao', P3, 'Aberta', { autorUid: ADMIN_UID }))
  );
  await ok('Admin cria evolução e protege paciente atomicamente', () => {
    const b = writeBatch(admin);
    b.update(doc(admin, 'pacientes', P3), { possuiEvolucoes: true });
    b.set(doc(admin, 'evolucoes', 'com-protecao'), dados('com-protecao', P3, 'Aberta', { autorUid: ADMIN_UID }));
    return b.commit();
  });
  await no('Paciente recém protegido não pode ser excluído', () =>
    deleteDoc(doc(admin, 'pacientes', P3))
  );
  await ok('Admin exclui cadastro e vínculo em lote', async () => {
    const id = 'paciente-descartavel';
    await setDoc(doc(admin, 'pacientes', id), { nome: 'Teste', possuiEvolucoes: false });
    await setDoc(doc(admin, 'vinculos', T + '_' + id), { tecnicoId: T, pacienteId: id });
    const b = writeBatch(admin);
    b.delete(doc(admin, 'vinculos', T + '_' + id));
    b.delete(doc(admin, 'pacientes', id));
    await b.commit();
    assert.equal((await getDoc(doc(admin, 'pacientes', id))).exists(), false);
  });

  await ok('Admin pode cadastrar técnico', () =>
    setDoc(doc(admin, 'tecnicos', 'novo-tecnico'), {
      nome: 'Novo Técnico'
    })
  );

  await ok('Admin pode excluir técnico sem pendência', () =>
    deleteDoc(doc(admin, 'tecnicos', 'novo-tecnico'))
  );

} catch (e) {
  reprovados++;

  console.error(
    'FALHOU: pré-condição ou preparação',
    e
  );

} finally {
  console.log('');
  console.log('======================================');
  console.log('RESULTADO DOS TESTES — ZELOCARE');
  console.log('======================================');
  console.log('Total de testes:', aprovados + reprovados);
  console.log('Testes aprovados:', aprovados);
  console.log('Testes reprovados:', reprovados);
  console.log('======================================');

  await ambiente.cleanup();

  if (reprovados) {
    process.exitCode = 1;
  }
}