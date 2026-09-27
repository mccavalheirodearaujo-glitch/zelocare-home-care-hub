# Ajustes de organização e usabilidade do ZeloCare

## Objetivo
Preservar a identidade e os fluxos já funcionais, simplificando Técnicos e reorganizando Evoluções por paciente, com persistência no navegador.

## O que será alterado

### Técnicos
- Migrar o cadastro para os campos Nome completo, Data de nascimento, Usuário e Senha.
- Remover CPF, COREN, telefone, e-mail e status da interface de Técnicos.
- Manter criação, edição e exclusão com os dados salvos no navegador.
- Não exibir senhas na listagem; apresentar uma tabela compacta com nome, nascimento, usuário e ações.
- Preservar registros existentes convertendo-os de forma compatível quando forem lidos.

### Home
- Adicionar uma área compacta “Aniversariantes” com técnicos do mês atual, ordenados pelo dia.
- Destacar discretamente quem faz aniversário hoje.
- Manter os indicadores e as últimas evoluções existentes.

### Textos e responsividade
- Remover descrições auxiliares abaixo dos títulos de Usuários, Técnicos, Pacientes e Evoluções.
- Ajustar cabeçalhos, tabelas, formulários e ações para não ultrapassarem a área disponível em telas menores.

### Evoluções
- Adicionar anexo de uma foto nos formulários de criação e edição, com pré-visualização, substituição e remoção.
- Salvar a imagem junto da evolução no armazenamento do navegador e exibi-la nos detalhes e no histórico correspondente.
- Trocar a listagem geral por uma seleção pesquisável de pacientes.
- Ao selecionar um paciente, mostrar somente seu histórico, em ordem da evolução mais recente para a mais antiga.
- Exibir data, técnico, descrição, foto quando houver e ações de visualizar/editar.
- Adicionar filtro por data inicial e final, botão Filtrar e opção Limpar.
- Validar datas e impedir período inicial posterior ao final, mostrando o estado vazio solicitado.

## Detalhes técnicos
- Continuar usando `localStorage`, sem backend ou banco de dados.
- Manter compatibilidade com técnicos e evoluções já armazenados.
- A foto será comprimida antes de ser salva para reduzir o risco de exceder o limite do navegador.
- Reutilizar as rotas atuais de criação, visualização e edição; a seleção e o histórico por paciente ficarão na rota `/evolucoes`.

## Verificação
- Testar criar, editar, listar e excluir técnicos, incluindo persistência após recarregar.
- Testar aniversariantes do mês e destaque do dia atual.
- Testar criar e editar evolução com foto, recarregar, visualizar e confirmar o vínculo ao paciente.
- Testar pesquisa de paciente, isolamento do histórico e filtros de período válidos e inválidos.
- Conferir visualmente telas desktop e compactas, sem estouro horizontal.
