# Revisão técnica do ZeloCare

## Tecnologias efetivamente implementadas

- Aplicação web em React 19 e TypeScript, com TanStack Start/Router.
- HTML gerado pelo React, CSS com Tailwind e JavaScript compilado do TypeScript: compatíveis com as tecnologias web previstas no TCC, sem necessidade de reescrita.
- Firebase Authentication para login por e-mail/senha, persistência da sessão e logout.
- Cloud Firestore com acesso pelo SDK Firebase no navegador.
- Vite para desenvolvimento e empacotamento. Node.js participa do ambiente de desenvolvimento, não é uma API REST de negócio implementada.
- O alvo de publicação do template é Cloudflare Workers; não deve ser descrito no TCC como um servidor Node.js independente.

## Correções realizadas

- Listas, seleções, consultas, edições, indicadores e exclusões das telas ativas consultam exclusivamente o Firestore. Registros legados do navegador não são exibidos, migrados ou apagados.
- Associações paciente–técnico usam a coleção `vinculos`, com IDs determinísticos. Registro e associações são gravados em um lote atômico; o sucesso só é confirmado após a conclusão. Exclusões confirmadas também removem as associações no mesmo lote. O histórico clínico não é excluído automaticamente.
- Removidas as listas demonstrativas restantes de Usuários e Vínculos e a identificação fixa de uma gestora. A conta conectada fornece o nome ou identificador exibido.
- Pacientes e técnicos mantêm ordenação alfabética; históricos mantêm ordem decrescente por atendimento. Consulta de histórico usa filtro de paciente no Firestore.
- Filtro de período utiliza calendário, limites inclusivos e rejeição de intervalos invertidos.
- Não foi implementado envio de fotos; campos de fotos preexistentes continuam preservados no Firestore.
- Login e telas gerais de erro padronizados, mantendo o verde e sem reformular os cadastros.
- Corrigida a importação de testes que causava erro de compilação.

## Verificações realizadas

- Compilação automática: último resultado `build OK` após as correções.
- Sete testes de ordenação, listas vazias, calendário e período passaram.
- Login renderizado sem erro ou rolagem horizontal em 1280, 768 e 390 pixels.
- Acesso sem sessão a Home, Pacientes, Técnicos e Evoluções retorna ao Login.
- Os módulos alterados são servidos sem erro de transformação.
- Consultas REST sem autenticação às coleções pacientes, tecnicos, evolucoes e vinculos retornaram HTTP 403. Isso indica rejeição dessas consultas, mas não substitui auditoria das regras publicadas nem verifica permissões de escrita ou diferenciação de perfis.

## Pendências e limites

- Não havia sessão Firebase autorizada no ambiente de testes. Cadastro, edição, exclusão, logout/login com conta real, persistência entre navegadores e aparência das telas autenticadas após estas mudanças permanecem sem validação ponta a ponta.
- Regras Firestore publicadas não estão disponíveis no repositório nem puderam ser lidas. É necessário revisar permissões de leitura/escrita, validação dos campos, perfis e acesso à coleção vinculos no Console Firebase antes de declarar confidencialidade/integridade plenamente atendidas.
- Nenhum documento ou conta do Firestore foi excluído durante a revisão. Identificar e apresentar registros potencialmente fictícios exige acesso autorizado; qualquer limpeza dependerá de confirmação explícita.
- Associações anteriormente armazenadas somente no navegador não foram migradas: devem ser refeitas conscientemente ou migradas em uma etapa autorizada, após separar registros reais dos exemplos.
- RNF01–04, RNF07 e RNF09 tiveram verificações parciais. RNF05 exige medição de desempenho; RNF06 exige teste autenticado entre sessões/navegadores; RNF11 e RNF12 exigem auditoria de permissões e procedimentos LGPD. Não se declara cumprimento integral.
- Firebase Authentication gerencia as contas; cadastrar um técnico é cadastrar seus dados profissionais, não criar automaticamente uma nova conta de autenticação.

## Tecnologias previstas, não implementadas

- React Native: aplicativo móvel separado, sem substituir esta aplicação web.
- API REST própria em Node.js: não implementada. Exigiria um serviço Node hospedado separadamente, validação de tokens Firebase, autorização, endpoints, CORS e integração do front-end; foi adiada para evitar reestruturação e não alterar a integração atual.
- MySQL: não utilizado e não previsto para migração; Firestore permanece o banco definitivo.