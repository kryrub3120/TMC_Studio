import { useUIStore } from "./store/useUIStore";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { LanguageProvider, type Language } from "@tmc/ui";
import { createDocument, type BoardDocument } from "@tmc/core";
import { BoardPage } from "./app/board/BoardPage";
import { useBoardStore } from "./store";
import { withCurrentStepElements } from "./store/slices/documentSlice";
import "@fontsource-variable/inter";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "./index.css";

// Local preview only. Never mount AppShell, restore a cloud project or initialize auth.
function openBoard(board: BoardDocument | null, title: string, lang: Language) {
  useUIStore.setState({ focusMode: false });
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
    // This frame edits the parent draft only. Never persist its contents to
    // Studio's guest slot or restore another user's previously open document.
    saveDocument: () => undefined,
    loadDocument: () => false,
    scheduleAutoSave: () => undefined,
    manualSave: async () => false,
    selectedIds: [],
    history: [{ elements, selectedIds: [] }],
    historyIndex: 0,
  });
  const localOnly = () =>
    window.alert(
      {
        pl: "Użyj „Zapisz i wróć” u góry panelu.",
        en: "Use Save and return above.",
        es: "Usa Guardar y volver arriba.",
      }[lang],
    );
  createRoot(document.getElementById("root")!).render(
    <LanguageProvider initialLanguage={lang}>
      <MemoryRouter initialEntries={["/board"]}>
        <BoardPage
          embedded
          startedFromContentImport
          onOpenProjectsDrawer={localOnly}
          onCloseProjectsDrawer={() => undefined}
          onCloseSettingsModal={() => undefined}
          onOpenAuthModal={localOnly}
          onOpenSettingsModal={localOnly}
          onOpenPricingModal={localOnly}
          onOpenLimitModal={localOnly}
          onRenameProject={localOnly}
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
