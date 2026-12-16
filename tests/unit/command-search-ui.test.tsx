// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GlobalSearchResponse } from "@/features/search/domain/types";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

import { CommandSearchDialog } from "@/components/layout/command-search-dialog";

const MOCK_RESPONSE: GlobalSearchResponse = {
  query: "docker",
  category: "all",
  total: 2,
  counts: {
    all: 2,
    topic: 0,
    content: 1,
    resource: 1,
    course_track: 0,
    navigation: 0,
  },
  results: [
    {
      id: "content-f14",
      kind: "content",
      category: "content",
      groupLabel: "Conteúdos Publicados",
      title: "F1.4 — Virtualização, Máquinas Virtuais e Noções de Containers",
      subtitle: "Containers Docker compartilham o kernel via namespaces e cgroups.",
      snippet: "...containers Docker isolam processos via Linux Namespaces...",
      href: "/estudos/e01-virtualizacao-maquinas-virtuais-nocoes-containers",
      external: false,
      code: "F1.4",
      badge: "v1 · ~28 min",
      badgeVariant: "success",
      meta: "E01 · Fundamentos de Computação",
      score: 120,
    },
    {
      id: "resource-docker",
      kind: "resource",
      category: "resource",
      groupLabel: "Biblioteca",
      title: "Docker Docs — What is a Container?",
      subtitle: "Guia oficial da Docker sobre arquitetura de containers.",
      href: "https://docs.docker.com/learn/content/what-is-a-container/",
      external: true,
      badge: "Docker",
      badgeVariant: "accent",
      meta: "Documentação · Tópicos: F1.4",
      score: 90,
    },
  ],
};

afterEach(() => {
  cleanup();
  pushMock.mockClear();
  vi.restoreAllMocks();
});

describe("CommandSearchDialog (Busca Global Ctrl + K)", () => {
  it("consulta /api/search, exibe resultados reais com trecho contextual e navega ao selecionar", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(MOCK_RESPONSE), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const onClose = vi.fn();
    render(<CommandSearchDialog open onClose={onClose} />);

    const input = screen.getByLabelText("Pesquisar na SOC Academy");
    fireEvent.change(input, { target: { value: "docker" } });

    await waitFor(() => {
      expect(
        screen.getByText(
          "F1.4 — Virtualização, Máquinas Virtuais e Noções de Containers",
        ),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText(/containers Docker isolam processos via Linux Namespaces/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Docker Docs — What is a Container?")).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalled();

    fireEvent.click(
      screen.getByText(
        "F1.4 — Virtualização, Máquinas Virtuais e Noções de Containers",
      ),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith(
      "/estudos/e01-virtualizacao-maquinas-virtuais-nocoes-containers",
    );
  });

  it("abre recursos externos da Biblioteca em nova aba com noopener,noreferrer", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(MOCK_RESPONSE), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);

    const onClose = vi.fn();
    render(<CommandSearchDialog open onClose={onClose} />);

    fireEvent.change(screen.getByLabelText("Pesquisar na SOC Academy"), {
      target: { value: "docker" },
    });

    await waitFor(() => {
      expect(
        screen.getByText("Docker Docs — What is a Container?"),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Docker Docs — What is a Container?"));
    expect(openSpy).toHaveBeenCalledWith(
      "https://docs.docker.com/learn/content/what-is-a-container/",
      "_blank",
      "noopener,noreferrer",
    );
  });
});
