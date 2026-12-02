# Zelocare Home Care Hub

Crie uma aplicação web chamada ZeloCare, um sistema para gerenciamento de clínicas de Home Care.

Neste momento quero desenvolver somente o FRONT-END WEB como um protótipo funcional para apresentação acadêmica. Não implemente backend, banco de dados ou autenticação real ainda. Utilize dados fictícios para demonstrar as funcionalidades.

A identidade visual deve utilizar principalmente verde e branco. O design deve ser profissional, moderno, simples, intuitivo e relacionado à área da saúde.

Crie uma tela de LOGIN contendo a marca textual "ZeloCare", o subtítulo "Sistema integrado para gestão de clínicas de Home Care", campo Login, campo Senha, opção "Lembrar acesso" e botão verde "Entrar".

Ao clicar em Entrar, qualquer login e senha preenchidos devem levar para o Dashboard.

No DASHBOARD, crie um menu lateral verde com a marca ZeloCare e as opções: Home, Usuários, Técnicos, Pacientes, Vínculos, Evoluções e Sair.

No topo, mostre "Olá, Maria Araújo!" e o perfil "Gestora".

Crie quatro cards de resumo: Pacientes Ativos: 32; Técnicos: 18; Evoluções Hoje: 24; Vínculos Ativos: 46.

Abaixo dos cards, crie atalhos para "Novo Paciente", "Novo Técnico", "Nova Evolução" e "Novo Vínculo".

Também crie uma tabela chamada "Últimas Evoluções", mostrando dados fictícios de paciente, técnico responsável, data, turno e status.

Crie a página PACIENTES com uma tabela de pacientes e botão "+ Novo Paciente".

Crie a página CADASTRO DE PACIENTE com os campos: Nome Completo, CPF, Data de Nascimento, Endereço, Número, Bairro, Cidade, UF e CEP. Crie também a seção "Dados do Atendimento", contendo Tipo de Atendimento (Particular ou Processo Judicial), Responsável/Familiar, Telefone do Responsável, Status do Paciente e área para assinatura do responsável. Adicione os botões Cancelar, Limpar e Salvar.

Faça os links do menu lateral funcionarem para navegar entre as páginas existentes. Os botões Home, Pacientes e Novo Paciente precisam funcionar.

Não é necessário conectar banco de dados. O objetivo é criar um protótipo navegável e visualmente convincente para demonstrar o início do desenvolvimento do sistema.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/af22e3df-9c84-4fc5-ba90-b6314f1d824c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
