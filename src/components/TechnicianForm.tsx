                    onClick={() => {
                      setAbrirPacientes(false);
                      setBuscaPaciente("");
                    }}
                    className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    aria-label="Fechar seleção de pacientes"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <input
                    type="search"
                    value={buscaPaciente}
                    onChange={(e) => setBuscaPaciente(e.target.value)}
                    placeholder="Buscar por nome ou CPF"
                    className="w-full rounded-lg border border-input bg-background py-2.5 pl-10 pr-4 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                {pacientesDisponiveis.length > 0 ? (
                  <div className="max-h-64 overflow-y-auto rounded-lg border border-border bg-card">
                    {pacientesDisponiveis.map((paciente) => (
                      <div
                        key={paciente.id}
                        className="flex items-center justify-between gap-4 border-b border-border px-4 py-3 last:border-0"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">{paciente.nome}</p>

                          <p className="mt-0.5 text-xs text-muted-foreground">
                            CPF {paciente.cpf || "não informado"}
                            {paciente.status ? ` • ${paciente.status}` : ""}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => selecionarPaciente(paciente.id)}
                          className="shrink-0 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
                        >
                          Adicionar
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-border bg-card px-4 py-6 text-center">
                    <p className="text-sm font-medium text-foreground">Nenhum paciente disponível</p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Todos os pacientes já estão selecionados ou nenhum corresponde à busca.
                    </p>
                  </div>
                )}

                <p className="mt-3 text-xs text-muted-foreground">
                  As alterações nos vínculos só serão salvas quando você clicar em “Salvar alterações”.
                </p>
              </div>
            )}
          </section>
        )}

        {/* =====================
            ACESSO AO SISTEMA
        ====================== */}

        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h3 className="mb-2 text-base font-semibold text-foreground">Acesso ao sistema</h3>
          <p className="mb-5 text-xs text-muted-foreground">O usuário é apenas uma identificação. O acesso real é gerenciado pelo Firebase Authentication; cadastrar um técnico aqui não cria uma conta de login.</p>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {campo(
              "usuario",
              "Usuário",
              <input
                className={inputClass}
                autoComplete="username"
                value={form.usuario}
                onChange={(e) => atualizar("usuario", e.target.value.toLowerCase().replace(/\s+/g, "."))}
              />,
            )}

            {/* Senhas não devem ser armazenadas em cadastros do Firestore. */}
          </div>
        </section>

        {/* =====================
            BOTÕES
        ====================== */}

        <div className="flex justify-end gap-3 pb-4">
          <button
            type="button"
            onClick={cancelar}
            disabled={salvando}
            className="rounded-lg border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={salvando}
            className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            {salvando ? "Salvando..." : tecnicoId ? "Salvar alterações" : "Salvar Técnico"}
          </button>
        </div>
      </form>
    </div>
  );
}
