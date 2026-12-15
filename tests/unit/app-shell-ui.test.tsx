// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/features/auth/actions", () => ({
  signOutAction: vi.fn(),
}));

import { AppShell } from "@/components/layout/app-shell";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.classList.remove("dark", "light");
});

describe("AppShell (Sidebar, Ctrl + K, Tema e Perfil)", () => {
  const user = {
    displayName: "Josué Trajano",
    roleTitle: "Analista SOC em Formação",
    email: "josuedev.trajano@gmail.com",
  };

  it("renderiza os 9 itens de navegação da referência com estado ativo e perfil real", () => {
    render(
      <AppShell user={user}>
        <div>Conteúdo principal</div>
      </AppShell>,
    );

    const expectedLinks = [
      "Início",
      "Roadmap",
      "Biblioteca",
      "Cursos",
      "Trilhas",
      "Avaliações",
      "Diário de Estudos",
      "Recursos",
      "Configurações",
    ];

    for (const label of expectedLinks) {
      expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
    }

    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByText("JT")).toBeInTheDocument();
    expect(screen.getByText("Josué Trajano")).toBeInTheDocument();
    expect(screen.getByText("Analista SOC em Formação")).toBeInTheDocument();
  });

  it("abre a pesquisa rápida com Ctrl + K, filtra resultados e fecha com Escape", () => {
    render(
      <AppShell user={user}>
        <div>Conteúdo principal</div>
      </AppShell>,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const dialog = screen.getByRole("dialog", {
      name: /Pesquisa rápida da SOC Academy/i,
    });
    expect(dialog).toBeInTheDocument();

    const searchInput = screen.getByLabelText("Pesquisar na SOC Academy");
    fireEvent.change(searchInput, { target: { value: "Configurações" } });
    expect(
      screen.getByText(/Perfil do usuário, preferências e segurança/i),
    ).toBeInTheDocument();

    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("alterna o controle de Modo Escuro e exibe menu de perfil com logout e notificações vazias", () => {
    render(
      <AppShell user={user}>
        <div>Conteúdo principal</div>
      </AppShell>,
    );

    // Toggle Modo Escuro
    const themeSwitch = screen.getByRole("switch", {
      name: /Alternar modo escuro/i,
    });
    expect(themeSwitch).toHaveAttribute("aria-checked", "true");

    fireEvent.click(themeSwitch);
    expect(themeSwitch).toHaveAttribute("aria-checked", "false");
    expect(document.documentElement.classList.contains("light")).toBe(true);

    fireEvent.click(themeSwitch);
    expect(themeSwitch).toHaveAttribute("aria-checked", "true");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    // Menu de perfil com logout
    fireEvent.click(screen.getByRole("button", { name: /Josué Trajano/i }));
    expect(
      screen.getByRole("menuitem", { name: /Configurações do perfil/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: /Encerrar sessão/i }),
    ).toBeInTheDocument();

    // Notificações sem dados inventados
    fireEvent.click(screen.getByRole("button", { name: "Notificações" }));
    expect(screen.getByText("0 pendentes")).toBeInTheDocument();
  });
});
