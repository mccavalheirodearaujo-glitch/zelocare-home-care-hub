# ZeloCare — ambiente dos técnicos

## Objetivo
Criar um ambiente web próprio para técnicos, voltado a celulares Android e iPhone, no mesmo projeto Firebase. O painel administrativo permanece no lugar, com seus cadastros, históricos e login preservados. Não será um aplicativo nativo de loja nesta etapa.

## O que será entregue
- Acesso separado em `/app/login`, sem substituir `/login` administrativo.
- Navegação inferior: Início, Meus pacientes, Nova evolução, Histórico e Meu perfil.
- Início com saudação, nome, COREN, quantidade e lista de pacientes vinculados.
- Pacientes em cartões e consulta dos dados necessários ao atendimento, sem edição cadastral.
- Nova evolução com paciente vinculado, técnico identificado pela conta, data, turno, descrição e assinatura desenhada na tela. Registros finalizados serão Concluídos; não haverá edição ou exclusão de registros concluídos pelo técnico.
- Histórico somente das próprias evoluções, com filtros por paciente e período, descrição integral e assinatura.
- Perfil usando o cadastro atual, sem cadastro de perfil adicional, com saída da conta.
- Verde e fundo claro, controles confortáveis para toque e telas de carregamento, erro e listas vazias.

## Alterações compatíveis necessárias
1. **Associar conta e cadastro:** acrescentar `authUid` ao documento existente do técnico e uma identificação confiável do cadastro na conta autenticada. A administração cria ou associa as credenciais; o aplicativo não associa contas pelo nome ou por um identificador digitado livremente. Nenhum cadastro será recriado ou associado automaticamente por aproximação.
2. **Assinatura por atendimento:** acrescentar campos opcionais à evolução para assinatura manuscrita, identidade autenticada, nome e COREN do signatário e momento da assinatura. Registros antigos continuam válidos e não serão regravados. A assinatura será limitada em tamanho e protegida pelas mesmas permissões clínicas; não será apresentada como assinatura digital certificada.
3. **Consulta administrativa:** mostrar a assinatura nas evoluções administrativas sem reformular a tela. Atualizar apenas as leituras necessárias para que novas evoluções apareçam em telas administrativas já abertas.
4. **Separação de acesso:** manter o formulário e o comportamento de login da administração, acrescentando somente a verificação de permissão na entrada do painel para impedir que uma conta de técnico o abra. Esconder menus não é suficiente.

Não criar coleções clínicas duplicadas, migrar dados do navegador, apagar registros ou inserir exemplos. Fotografias ficam fora desta etapa: não existe envio seguro implementado atualmente e o requisito permite omiti-las.

## Segurança: condição para ativação
As regras Firestore publicadas não estão disponíveis no projeto. Também não há associação de contas implementada no cadastro atual; a função administrativa existente ainda não está conectada ao formulário.

Antes de liberar dados clínicos:
- Obter e revisar as regras atualmente publicadas, preservando as permissões legítimas da administração.
- Confirmar a configuração administrativa por formulário seguro quando necessária; nunca solicitar chave privada no chat.
- Integrar criação/associação das contas, garantindo unicidade e tratamento de falhas parciais, sem armazenar senhas.
- Aplicar regras que restrinjam vínculos, pacientes e evoluções ao técnico autenticado; impedir alteração de responsável, vínculo, perfil de acesso e registros concluídos.
- Validar com contas autorizadas da administração e de pelo menos dois técnicos. Sem regras publicadas e contas de teste disponíveis, informar explicitamente a pendência e não declarar o ambiente seguro ou concluído.

## Detalhes técnicos
- Preservar TanStack Start, React, TypeScript e a configuração Firebase existente.
- Isolar páginas e serviços do ambiente dos técnicos sob `/app`, com instância de sessão Firebase separada para não substituir a sessão administrativa no mesmo navegador.
- Reutilizar `pacientes`, `tecnicos`, `vinculos` e `evolucoes`, seus IDs e campos existentes. Preservar datas DD/MM/AAAA, turnos Manhã/Tarde/Noite e `criadaEm` numérico.
- Identidade e atribuições gerenciadas por operação administrativa autenticada; verificar conta, projeto e alvo de cada operação, sem aceitar UID arbitrário como prova de autorização.
- Consultas e assinaturas em tempo real limitadas ao cadastro do técnico, seus vínculos e suas evoluções. Cancelar consultas e limpar dados exibidos ao sair ou perder vínculo.
- Reutilizar ordenação e filtros existentes; evitar buscas amplas que carreguem pacientes ou técnicos de outras equipes.
- Versionar e testar regras antes de publicar alterações; não substituir regras desconhecidas por uma política genérica.
- Assinatura com desenho por toque, limpeza, restauração e proteção contra duplo envio. A exibição nos PDFs fica para uma etapa futura, conforme o pedido.
- Cada nova página recebe título e descrição próprios.

## Validação
- Testes de permissões: técnico A não lê pacientes sem vínculo, não lê evoluções de B, não falsifica responsável nem altera registros concluídos; remoção de vínculo impede novo atendimento e acesso ao paciente.
- Testes de integridade: data válida, campos obrigatórios, assinatura associada ao atendimento e envio repetido sem duplicação.
- Fluxo real em celular: login → paciente vinculado → nova evolução assinada → confirmação → histórico → leitura no painel administrativo.
- Conferência da navegação em celular, tablet e desktop; regressão dos cadastros e login administrativos.
- Nenhuma exclusão ou gravação em dados reais para testes sem autorização.

## Ordem de execução
1. Associação de identidade e regras de acesso, com as configurações autorizadas.
2. Ambiente móvel isolado e consultas restritas.
3. Registro assinado, histórico e integração mínima de leitura administrativa.
4. Testes de isolamento e validação dos dois ambientes; documentar qualquer limite restante.