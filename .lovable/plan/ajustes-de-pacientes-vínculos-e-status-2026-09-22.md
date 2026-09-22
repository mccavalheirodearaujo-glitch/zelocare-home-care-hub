# Ajustes de pacientes, vínculos e status

## Implementação
- Permitir editar pacientes pela coluna Ações, reutilizando o formulário preenchido e atualizando o mesmo registro no armazenamento local.
- Manter a exclusão com confirmação e disponibilizar as ações Editar e Excluir para cada paciente; pacientes fictícios serão editáveis e, ao salvar, passarão a ter uma versão persistida sem duplicação visual.
- Exibir na lista as mensagens de sucesso após atualização ou exclusão.
- Ocultar Vínculos do menu, dos indicadores e dos atalhos do Dashboard, mantendo o código da página existente.
- Padronizar status de paciente para Ativo, Internado no Hospital, Óbito e Atendimento Suspenso.
- Padronizar status de evolução para Aberta e Concluída, sem reorganizar a página.

## Detalhes técnicos
- Criar uma rota de edição por identificador e compartilhar o formulário atual entre cadastro e edição, preservando máscaras, validações e assinatura.
- Atualizar as funções de armazenamento local para localizar, substituir e excluir registros sem duplicatas.
- Manter CPF, CEP, data, assinatura, navegação e demais páginas inalterados.

## Validação
- Testar cadastro existente, edição sem duplicação, persistência após recarregar, confirmação de exclusão, mensagens e ausência visual de Vínculos.
- Conferir os quatro status de paciente e os dois status de evolução em todas as telas afetadas.
