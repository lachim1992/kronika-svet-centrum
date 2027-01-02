import { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import ErrorBoundary from "@/components/ErrorBoundary";
import { useParams, useNavigate } from "react-router-dom";
import { useGameSession, useGameSessionLegacy } from "@/hooks/useGameSession";
import { useAuth } from "@/hooks/useAuth";
import { useEntityIndex } from "@/hooks/useEntityIndex";
import { supabase } from "@/integrations/supabase/client";
import { Scroll } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useNextTurn } from "@/hooks/useNextTurn";
import { DevModeProvider } from "@/hooks/useDevMode";
import AppHeader from "@/components/layout/AppHeader";
import ResourceHUD from "@/components/layout/ResourceHUD";
import DevHUD from "@/components/dev/DevHUD";
import AppShell from "@/components/layout/AppShell";
import type { TabId } from "@/components/layout/BottomNav";
import WorldEventDetailPanel from "@/components/WorldEventDetailPanel";
import GameHubFAB from "@/components/layout/GameHubFAB";
import GameChatFAB from "@/components/GameChatFAB";
import FoundSettlementDialog from "@/components/FoundSettlementDialog";
import UprisingDialog from "@/components/UprisingDialog";
import Chronicle0Overlay from "@/components/Chronicle0Overlay";
import VictoryScreen from "@/components/VictoryScreen";
import MultiplayerLobby from "@/components/MultiplayerLobby";
import HomeTab from "@/pages/game/HomeTab";
import WorldTab from "@/pages/game/WorldTab";
import RealmTab from "@/pages/game/RealmTab";
import FeedTab from "@/pages/game/FeedTab";
import ChroniclesTab from "@/pages/game/ChroniclesTab";
import CodexTab from "@/pages/game/CodexTab";
import AtlasTab from "@/pages/game/AtlasTab";
import ProfileTab from "@/pages/game/ProfileTab";
import DevTab from "@/pages/game/DevTab";
import ChroWikiTab from "@/pages/game/ChroWikiTab";
import CouncilTab from "@/pages/game/CouncilTab";
import ArmyTab from "@/pages/game/ArmyTab";
import EconomyTab from "@/pages/game/EconomyTab";
import WorldMapTab from "@/pages/game/WorldMapTab";
import EngineTab from "@/pages/game/EngineTab";
import GamesTab from "@/pages/game/GamesTab";
import AILabTab from "@/pages/game/AILabTab";
import CityActionsPopover from "@/components/map/CityActionsPopover";

const Dashboard = ({ editorInitiallyOpen = false }: { editorInitiallyOpen?: boolean }) => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const gameSession = useGameSession(sessionId || null);
  const {
    session, events, memories, chronicles, cityStates, responses,
    players, cities, wonders, entityTraits,
    realmResources, militaryStacks,
    civilizations, greatPersons, declarations, worldCrises, secretObjectives,
    loading, refetch,
  } = gameSession;
  // Legacy data — opt-in for allowlisted consumers (GameHubFAB, CouncilTab)
  const { resources, armies, trades } = useGameSessionLegacy(gameSession);

  const entityIndex = useEntityIndex(sessionId);

  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [worldEntityTarget, setWorldEntityTarget] = useState<{ type: string; id: string } | null>(null);
  const [eventDetailId, setEventDetailId] = useState<string | null>(null);
  const [showNewTurnDialog, setShowNewTurnDialog] = useState(false);
  const [newTurnNumber, setNewTurnNumber] = useState(0);
  const prevTurnRef = useRef<number | null>(null);
  const [myRole, setMyRole] = useState<string>("player");
  const [canEditMap, setCanEditMap] = useState(false);
  const [myPlayerName, setMyPlayerName] = useState("Hráč");
  const [worldFoundation, setWorldFoundation] = useState<any>(null);
  const [codexEntityTarget, setCodexEntityTarget] = useState<{ type: string; id: string } | null>(null);
  const [wikiEntityTarget, setWikiEntityTarget] = useState<{ type: string; id: string } | null>(null);
  const [showFoundDialog, setShowFoundDialog] = useState(false);
  const [chronicle0, setChronicle0] = useState<{ text: string; title: string; sidebar: any } | null>(null);
  const [showChronicle0, setShowChronicle0] = useState(false);
  const [showVictory, setShowVictory] = useState(false);
  const [feedLink, setFeedLink] = useState<{ section: "events" | "rumors" } | null>(null);
  const [chronicleLink, setChronicleLink] = useState<{ section: "mychronicle" | "worldchronicle" } | null>(null);
  const [realmLink, setRealmLink] = useState<{ section: "trade" | "diplomacy" | "decl"; cityId: string | null } | null>(null);
  useEffect(() => {
    if (activeTab !== "feed") setFeedLink(null);
    if (activeTab !== "chronicles") setChronicleLink(null);
    if (activeTab !== "realm") setRealmLink(null);
  }, [activeTab]);
  const [cityActionsTarget, setCityActionsTarget] = useState<string | null>(null);
  const [mapDetailOpen, setMapDetailOpen] = useState(false);
  // Admin editor runs on the game map itself, so the camera and the selected world stay put.
  const [mapEditorOpen, setMapEditorOpen] = useState(editorInitiallyOpen);
  const [mapResetSignal, setMapResetSignal] = useState(0);
  useEffect(() => { if (editorInitiallyOpen) setActiveTab("worldmap"); }, [editorInitiallyOpen]);
  const gridKind = worldFoundation?.grid_kind === "square4" ? "square4" : "hex6";
  const userId = user?.id;
  const fallbackPlayerName = players[0]?.player_name;

  const currentTurn = session?.current_turn ?? 0;

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    if (tab !== "worldmap") {
      setMapDetailOpen(false);
      setMapResetSignal(value => value + 1);
    }
  };

  useEffect(() => {
    if (!user?.id || players.length === 0) return;
    const linkedPlayer = players.find((player: any) => player.user_id === user.id);
    if (linkedPlayer?.player_name && linkedPlayer.player_name !== myPlayerName) {
      setMyPlayerName(linkedPlayer.player_name);
    }
  }, [players, user?.id, myPlayerName]);

  // ── Single projector: project current player's realm from session-scoped array ──
  const myRealm = useMemo(
    () => (realmResources || []).find((r: any) => r.player_name === myPlayerName) || null,
    [realmResources, myPlayerName]
  );

  const isMultiplayer = session?.game_mode === "tb_multi";

  const { processing: turnProcessing, processNextTurn, turnProblem, resumeTurn, canResume } = useNextTurn({
    sessionId: session?.id || sessionId || "",
    currentTurn,
    playerName: myPlayerName,
    gameMode: session?.game_mode,
    resolvingTurn: session?.resolving_turn,
    onComplete: refetch,
  });

  // Auto-trigger next turn when all multiplayer players have closed
  const allPlayersClosed = players.length > 1 && players.every(p => p.turn_closed);
  const prevAllClosed = useRef(false);
  const commitLockRef = useRef(false);

  useEffect(() => {
    if (!isMultiplayer) return;
    if (allPlayersClosed && !prevAllClosed.current && !turnProcessing && !turnProblem && !commitLockRef.current) {
      // All players just closed — auto-trigger next turn (with lock to prevent race condition)
      prevAllClosed.current = true;
      commitLockRef.current = true;
      processNextTurn().finally(() => { commitLockRef.current = false; });
    } else if (!allPlayersClosed) {
      prevAllClosed.current = false;
    }
  }, [allPlayersClosed, isMultiplayer, turnProcessing, turnProblem, processNextTurn]);

  // ── Detect turn change and show notification to all players ──
  useEffect(() => {
    if (currentTurn === 0) return;
    if (prevTurnRef.current === null) {
      // Initial load — don't show dialog
      prevTurnRef.current = currentTurn;
      return;
    }
    if (currentTurn > prevTurnRef.current) {
      setNewTurnNumber(currentTurn);
      setShowNewTurnDialog(true);
      prevTurnRef.current = currentTurn;
    }
  }, [currentTurn]);

  useEffect(() => {
    if (!userId || !sessionId) return;

    const fetchMembership = async () => {
      const [membershipRes, globalRoleRes, sessionPlayersRes] = await Promise.all([
        supabase
          .from("game_memberships")
          .select("player_name, role")
          .eq("user_id", userId)
          .eq("session_id", sessionId)
          .single(),
        supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", userId)
          .in("role", ["admin", "moderator"]),
        supabase
          .from("game_players")
          .select("player_name, user_id")
          .eq("session_id", sessionId)
          .eq("user_id", userId)
          .maybeSingle(),
      ]);

      const globalRoles = (globalRoleRes.data || []).map((r: { role: string }) => r.role);
      setCanEditMap(globalRoles.includes("admin"));
      const globalRole = globalRoles.includes("admin")
        ? "admin"
        : globalRoles.includes("moderator")
          ? "moderator"
          : null;

      const canonicalPlayerName = membershipRes.data?.player_name || sessionPlayersRes.data?.player_name;

      const rank = (r: string) => (r === "admin" ? 3 : r === "moderator" ? 2 : 1);

      if (canonicalPlayerName) {
        let role = membershipRes.data?.role || "player";
        // Global role always wins when it is higher than the per-game role
        if (globalRole && rank(globalRole) > rank(role)) {
          role = globalRole;
        }
        setMyRole(role);
        setMyPlayerName(canonicalPlayerName);
      } else {
        const observerPlayerName = fallbackPlayerName || localStorage.getItem("ch_playerName") || "Hráč";
        setMyPlayerName(observerPlayerName);
        setMyRole(globalRole || "player");
      }

    };

    const fetchFoundation = async () => {
      const { data } = await supabase
        .from("world_foundations")
        .select("*")
        .eq("session_id", sessionId)
        .single();
      if (data) setWorldFoundation(data);
    };

    const fetchChronicle0 = async () => {
      const dismissKey = `chronicle0_dismissed_${sessionId}`;
      if (localStorage.getItem(dismissKey)) return;

      const { data } = await supabase
        .from("chronicle_entries")
        .select("text, references")
        .eq("session_id", sessionId)
        .eq("source_type", "chronicle_zero")
        .maybeSingle();

      if (data && data.text) {
        const refs = data.references as any || {};
        setChronicle0({
          text: data.text,
          title: refs.title || "Kronika Počátku",
          sidebar: refs.sidebar || {},
        });
        setShowChronicle0(true);
      }
    };

    fetchMembership();
    fetchFoundation();
    fetchChronicle0();
  }, [userId, sessionId, fallbackPlayerName]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center animate-fade-in">
          <Scroll className="h-12 w-12 text-primary mx-auto mb-4 animate-pulse" />
          <p className="font-display text-lg text-muted-foreground">Načítání herního světa...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <p className="font-display text-lg">Hra nenalezena</p>
          <Button onClick={() => navigate("/games")}>Zpět na úvod</Button>
        </div>
      </div>
    );
  }

  // Show multiplayer lobby if game is in lobby/generating state
  const initStatus = (session as any).init_status;
  if (session.game_mode === "tb_multi" && (initStatus === "lobby" || initStatus === "generating")) {
    return (
      <MultiplayerLobby
        sessionId={session.id}
        roomCode={session.room_code}
        worldName={worldFoundation?.world_name || "Nový svět"}
        maxPlayers={session.max_players}
        isHost={myRole === "admin"}
        myPlayerName={myPlayerName}
        onGameStart={() => refetch()}
      />
    );
  }

  const openModule = (tab: string) => {
    if (tab === "trade" || tab === "diplomacy" || tab === "decl") {
      setRealmLink({ section: tab, cityId: null });
      handleTabChange("realm");
    } else {
      handleTabChange(tab as TabId);
    }
  };

  const handleAction = (action: string, payload?: any) => {
    console.log(`Dashboard handleAction: ${action}`);

    if (action === "found_city") {
      setShowFoundDialog(true);
      return;
    }

    if (action === "view_declarations") return openModule("decl");
    if (action === "view_rumors" || action === "create_event" || action === "view_drafts") {
      setFeedLink({ section: action === "view_rumors" ? "rumors" : "events" });
      return handleTabChange("feed");
    }
    if (action === "write_chronicle" || action === "open_chronicles") {
      setChronicleLink({ section: action === "write_chronicle" ? "mychronicle" : "worldchronicle" });
      return handleTabChange("chronicles");
    }
    const tabMap: Record<string, TabId> = {
      open_realm: "home",
      manage_armies: "army",
      view_threats: "realm",
      add_rumor: "chronicles",
      add_city_rumor: "chronicles",
      add_aftermath_rumor: "chronicles",
      generate_city_story: "chronicles",
      add_related_entity: "codex",
      no_actions: "feed",
      dev_gen_descriptions: "dev",
      dev_gen_images: "dev",
      dev_gen_rumors: "dev",
      dev_hydrate: "dev",
    };
    const target = tabMap[action];
    if (!target) return;
    handleTabChange(target);
    if (!["open_realm", "manage_armies", "view_threats"].includes(action)) {
      toast.info("Otevřen související modul. Přímá akce zatím není dostupná.");
    }
  };

  const handleEntityClick = (type: string, id: string) => {
    if (type === "event") {
      setEventDetailId(id);
      return;
    }
    // All entity types go to ChroWiki as the single unified detail view
    setWikiEntityTarget({ type, id });
    setActiveTab("wiki");
  };

  /** Map double-click on a city marker → open contextual actions popover (Wiki is one of the actions). */
  const handleCityClickToWiki = (cityId: string) => {
    setCityActionsTarget(cityId);
  };

  const handleOpenWikiFromPopover = (cityId: string) => {
    setWikiEntityTarget({ type: "city", id: cityId });
    setActiveTab("wiki");
  };

  const sharedProps = {
    sessionId: session.id,
    session,
    events, memories, chronicles, cityStates, responses, players, cities,
    resources, armies, trades, wonders, entityTraits, civilizations,
    realmResources, militaryStacks,
    realm: myRealm,
    greatPersons, declarations, worldCrises, secretObjectives,
    currentPlayerName: myPlayerName,
    currentTurn,
    myRole,
    worldFoundation,
    entityIndex,
    onRefetch: refetch,
    onEventClick: (id: string) => setEventDetailId(id),
    onEntityClick: handleEntityClick,
  };

  return (
    <DevModeProvider allowed={myRole === "admin"}>
    <AppShell
      activeTab={activeTab}
      hideChrome={mapEditorOpen && canEditMap && activeTab === "worldmap"}
      onTabChange={handleTabChange}
      showDevTab={myRole === "admin"}
      worldName={worldFoundation?.world_name}
      mapBackground={
        <WorldMapTab
          sessionId={session.id}
          currentPlayerName={myPlayerName}
          myRole={myRole}
          worldName={worldFoundation?.world_name}
          currentTurn={session.current_turn}
          onCityClick={handleCityClickToWiki}
          gridKind={gridKind}
          backgroundMode={activeTab !== "worldmap" && !mapDetailOpen}
          editorActive={mapEditorOpen && canEditMap && activeTab === "worldmap"}
          onEditorClose={() => setMapEditorOpen(false)}
          onDetailOpenChange={setMapDetailOpen}
          resetSignal={mapResetSignal}
          citiesVersion={cities.map(city => `${city.id}:${city.grid_x}:${city.grid_y}:${city.province_q}:${city.province_r}`).join("|")}
        />
      }
      header={
        <AppHeader
          roomCode={session.room_code}
          currentTurn={currentTurn}
          worldName={worldFoundation?.world_name}
          playerName={myPlayerName}
          myRole={myRole}
          currentSessionId={session.id}
          onNextTurn={turnProblem ? undefined : processNextTurn}
          onCloseTurn={async () => {
            const me = players.find((p: any) => p.player_name === myPlayerName);
            if (!me) return;
            const { closeTurnForPlayer } = await import("@/hooks/useGameSession");
            await closeTurnForPlayer(session.id, me.player_number);
            await supabase.from("world_action_log").insert({
              session_id: session.id,
              player_name: myPlayerName,
              turn_number: currentTurn,
              action_type: "other",
              description: `${myPlayerName} uzavřel kolo ${currentTurn}`,
            });
            toast.success("Kolo uzavřeno.");
            refetch();
          }}
          turnProcessing={turnProcessing}
          players={players}
          gameMode={session?.game_mode}
          myTurnClosed={players.find((p: any) => p.player_name === myPlayerName)?.turn_closed || false}
          onOpenCouncil={() => setActiveTab("council")}
        />
      }
      resourceHud={
        <>
          {turnProblem && (
            <div role="alert" className="border-b border-destructive/30 bg-background px-4 py-2 text-sm text-destructive">
              {turnProblem}
              {canResume && (
                <Button size="sm" variant="outline" className="ml-3 h-7" disabled={turnProcessing} onClick={resumeTurn}>
                  {turnProcessing ? "Dokončuji…" : "Dokončit rozpracovaný tah"}
                </Button>
              )}
            </div>
          )}
          <ResourceHUD sessionId={session.id} playerName={myPlayerName} cities={cities} currentTurn={currentTurn} realm={myRealm} />
          <DevHUD sessionId={session.id} currentTurn={currentTurn} playerName={myPlayerName} />
        </>
      }
      bottomExtras={
        <>
          <div className={mapEditorOpen && activeTab === "worldmap" ? "hidden" : mapDetailOpen ? "hidden md:contents" : "contents"}>
          {isMultiplayer && (
            <GameChatFAB
              sessionId={session.id}
              playerName={myPlayerName}
              currentTurn={currentTurn}
              players={players.map((p: any) => p.player_name)}
            />
          )}
          <GameHubFAB
            currentSessionId={session.id}
            worldName={worldFoundation?.world_name}
            currentTurn={currentTurn}
            playerName={myPlayerName}
            onAction={handleAction}
            activeTab={activeTab}
            myRole={myRole}
            events={events}
            cities={cities}
            wonders={wonders}
            armies={armies}
            resources={resources}
            declarations={declarations}
            chronicles={chronicles}
            players={players}
          />
          </div>
          <FoundSettlementDialog
            open={showFoundDialog}
            onClose={() => setShowFoundDialog(false)}
            sessionId={session.id}
            currentPlayerName={myPlayerName}
            currentTurn={currentTurn}
            myRole={myRole}
            onCreated={(cityId) => {
              refetch();
              setWikiEntityTarget({ type: "city", id: cityId });
              setActiveTab("wiki");
            }}
          />
          <WorldEventDetailPanel
            eventId={eventDetailId}
            open={!!eventDetailId}
            onClose={() => setEventDetailId(null)}
            onEventClick={(id) => setEventDetailId(id)}
          />
          <UprisingDialog
            sessionId={session.id}
            playerName={myPlayerName}
            currentTurn={currentTurn}
            onResolved={() => refetch()}
          />
          {chronicle0 && (
            <Chronicle0Overlay
              open={showChronicle0}
              onClose={() => {
                setShowChronicle0(false);
                localStorage.setItem(`chronicle0_dismissed_${session.id}`, "1");
              }}
              title={chronicle0.title}
              text={chronicle0.text}
              sidebar={chronicle0.sidebar}
              worldName={worldFoundation?.world_name}
              onEntityClick={handleEntityClick}
            />
          )}
          <VictoryScreen
            sessionId={session.id}
            open={showVictory}
            onClose={() => setShowVictory(false)}
          />

          {/* New Turn Notification Dialog */}
          {showNewTurnDialog && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
              <div className="bg-card border border-primary/30 rounded-xl shadow-2xl p-8 max-w-md w-full mx-4 text-center space-y-4 animate-scale-in">
                <div className="text-5xl">⏳</div>
                <h2 className="font-display text-2xl font-bold text-foreground">
                  Rok {newTurnNumber}
                </h2>
                <p className="text-muted-foreground text-sm">
                  Čas se posunul vpřed. Nový rok začíná — prozkoumej změny ve svém království a naplánuj další kroky.
                </p>
                <Button
                  size="lg"
                  className="w-full font-display"
                  onClick={() => setShowNewTurnDialog(false)}
                >
                  Vstoupit do nového roku
                </Button>
              </div>
            </div>
          )}
        </>
      }
    >
      <ErrorBoundary>
      <div className={activeTab === "worldmap" || mapDetailOpen ? "hidden" : "map-workspace-panel"}>
      {activeTab === "home" && <HomeTab {...sharedProps} onFoundCity={() => setShowFoundDialog(true)} onTabChange={openModule} />}
      {activeTab === "world" && <WorldTab {...sharedProps} worldEntityTarget={worldEntityTarget} onClearWorldEntityTarget={() => setWorldEntityTarget(null)} />}
      {activeTab === "realm" && <RealmTab {...sharedProps} entry={realmLink} />}
      {activeTab === "army" && (
        <ArmyTab
          sessionId={session.id}
          currentPlayerName={myPlayerName}
          currentTurn={currentTurn}
          myRole={myRole}
          cities={cities}
          realm={myRealm}
          onRefetch={refetch}
        />
      )}
      {activeTab === "economy" && (
        <EconomyTab
          sessionId={session.id}
          currentPlayerName={myPlayerName}
          currentTurn={currentTurn}
          cities={cities}
          realm={(realmResources || []).find((r: any) => r.player_name === myPlayerName) ?? null}
          myRole={myRole}
          onEntityClick={handleEntityClick}
          onRefetch={refetch}
          onTabChange={openModule}
        />
      )}
      {activeTab === "chronicles" && <ChroniclesTab {...sharedProps} entry={chronicleLink} />}
      {activeTab === "feed" && <FeedTab {...sharedProps} entry={feedLink} />}
      {activeTab === "engine" && (
        <EngineTab
          sessionId={session.id}
          currentPlayerName={myPlayerName}
          currentTurn={currentTurn}
          myRole={myRole}
        />
      )}
      {activeTab === "atlas" && <AtlasTab sessionId={session.id} currentPlayerName={myPlayerName} currentTurn={currentTurn} />}
      {activeTab === "codex" && <CodexTab {...sharedProps} codexEntityTarget={codexEntityTarget} onClearEntityTarget={() => setCodexEntityTarget(null)} />}
      {activeTab === "games" && (
        <GamesTab
          sessionId={session.id}
          currentPlayerName={myPlayerName}
          currentTurn={currentTurn}
          myRole={myRole}
          cities={cities}
          onRefetch={refetch}
        />
      )}
      {activeTab === "wiki" && <ChroWikiTab sessionId={session.id} currentPlayerName={myPlayerName} myRole={myRole} currentTurn={currentTurn} epochStyle={session.epoch_style} memories={memories} players={players} entityIndex={entityIndex} onEntityClick={handleEntityClick} wikiEntityTarget={wikiEntityTarget} onClearWikiEntityTarget={() => setWikiEntityTarget(null)} />}
      {activeTab === "council" && (
        <CouncilTab
          sessionId={session.id}
          session={session}
          currentPlayerName={myPlayerName}
          currentTurn={currentTurn}
          myRole={myRole}
          events={events}
          cities={cities}
          resources={resources}
          armies={armies}
          trades={trades}
          declarations={declarations}
          worldCrises={worldCrises}
          cityStates={cityStates}
          players={players}
          onRefetch={refetch}
        />
      )}
      {activeTab === "dev" && (
        <DevTab
          sessionId={session.id}
          currentPlayerName={myPlayerName}
          currentTurn={currentTurn}
          turnProblem={turnProblem}
          myRole={myRole}
          onRefetch={refetch}
          citiesCount={cities.length}
          eventsCount={events.length}
          wondersCount={wonders.length}
          memoriesCount={memories.length}
          playersCount={players.length}
        />
      )}
      {activeTab === "ailab" && (
        <AILabTab sessionId={session.id} myRole={myRole} onRefetch={refetch} />
      )}
      </div>
      {canEditMap && createPortal(
        <Button size="sm" variant="secondary" className={`fixed bottom-20 left-4 z-[80] shadow-lg ${mapEditorOpen && activeTab === "worldmap" ? "hidden" : mapDetailOpen ? "hidden md:inline-flex" : ""}`}
          onClick={() => { setMapDetailOpen(false); setActiveTab("worldmap"); setMapEditorOpen(true); }}>
          ★ Editor hry
        </Button>,
        document.body,
      )}
      <CityActionsPopover
        open={!!cityActionsTarget}
        cityId={cityActionsTarget}
        sessionId={session?.id || ""}
        currentPlayerName={myPlayerName}
        currentTurn={currentTurn}
        knownCoords={new Set()}
        onClose={() => setCityActionsTarget(null)}
        onOpenWiki={handleOpenWikiFromPopover}
        onOpenTrade={() => {
          setRealmLink({ section: "trade", cityId: cityActionsTarget });
          handleTabChange("realm");
        }}
        onOpenDiplomacy={() => {
          setRealmLink({ section: "diplomacy", cityId: cityActionsTarget });
          handleTabChange("realm");
        }}
        onOpenArmy={() => handleTabChange("army")}
      />
      </ErrorBoundary>
    </AppShell>
    </DevModeProvider>
  );
};

export default Dashboard;
