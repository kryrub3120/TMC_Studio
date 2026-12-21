import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { LanguageProvider, type Language } from "@tmc/ui";
import { createDocument, type BoardDocument } from "@tmc/core";
import { BoardPage } from "./app/board/BoardPage";
import { useBoardStore } from "./store";
import { withCurrentStepElements } from "./store/slices/documentSlice";
import "@fontsource-variable/inter";
import "./index.css";

// Local preview only. Never mount AppShell, restore a cloud project or initialize auth.
function openBoard(board: BoardDocument | null, title: string, lang: Language) {
  const doc = board ? structuredClone(board) : createDocument(title);
  if (!board) doc.steps[0].elements = [];
  const currentStepIndex = doc.steps[doc.currentStepIndex]
    ? doc.currentStepIndex
    : 0;
  const elements = doc.steps[currentStepIndex].elements;
  useBoardStore.setState({
    document: doc,
    currentStepIndex,
    elements,
    cloudProjectId: null,
    selectedIds: [],
    history: [{ elements, selectedIds: [] }],
    historyIndex: 0,
  });
  const localOnly = () =>
    window.alert(
      {
        pl: "Tryb lokalny. Użyj „Zapisz i wróć” u góry panelu.",
        en: "Local mode. Use Save and return above.",
        es: "Modo local. Usa Guardar y volver arriba.",
      }[lang],
    );
  createRoot(document.getElementById("root")!).render(
    <LanguageProvider initialLanguage={lang}>
      <MemoryRouter initialEntries={["/board"]}>
        <BoardPage
          startedFromContentImport
          onOpenProjectsDrawer={localOnly}
          onCloseProjectsDrawer={() => undefined}
          onCloseSettingsModal={() => undefined}
          onOpenAuthModal={localOnly}
          onOpenSettingsModal={localOnly}
          onOpenPricingModal={localOnly}
          onOpenLimitModal={localOnly}
          onRenameProject={localOnly}
          onEditLineupPreset={() => false}
        />
      </MemoryRouter>
    </LanguageProvider>,
  );
  return () => {
    const {
      document: live,
      elements,
      currentStepIndex,
    } = useBoardStore.getState();
    return {
      ...live,
      currentStepIndex,
      steps: withCurrentStepElements(live.steps, currentStepIndex, elements),
      updatedAt: new Date().toISOString(),
    };
  };
}
if (window.parent !== window) Object.assign(window, { openBoard });
