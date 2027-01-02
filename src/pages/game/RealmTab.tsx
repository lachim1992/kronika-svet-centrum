import { useEffect, useState } from "react";
import TradePanel from "@/components/TradePanel";
import CivilizationDNA from "@/components/CivilizationDNA";
import EntityTraitsPanel from "@/components/EntityTraitsPanel";
import DiplomacyPanel from "@/components/DiplomacyPanel";
import WarRoomPanel from "@/components/WarRoomPanel";
import DeclarationsPanel from "@/components/DeclarationsPanel";
import SecretObjectivesPanel from "@/components/SecretObjectivesPanel";
import TurnProgressionPanel from "@/components/TurnProgressionPanel";
import RealmDashboard from "@/components/RealmDashboard";
import TradeFlowExplorer from "@/components/economy/TradeFlowExplorer";
import RealmPopulationAnalytics from "@/components/realm/RealmPopulationAnalytics";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeftRight, Shield, Swords, Feather, Megaphone, Target, Sparkles, Clock, Crown, Users } from "lucide-react";

interface Props {
  entry?: { section: "trade" | "diplomacy"; cityId: string | null } | null;
  sessionId: string;
  session: any;
  events: any[];
  memories: any[];
  players: any[];
  cities: any[];
  wonders: any[];
  armies: any[];
  militaryStacks: any[];
  resources: any[];
  trades: any[];
  entityTraits: any[];
  civilizations: any[];
  declarations: any[];
  worldCrises: any[];
  secretObjectives: any[];
  cityStates: any[];
  chronicles: any[];
  realm?: any;
  currentPlayerName: string;
  currentTurn: number;
  myRole: string;
  onRefetch: () => void;
}

const RealmTab = ({
  sessionId, session, events, memories, players, cities, wonders, armies, militaryStacks,
  resources, trades, entityTraits, civilizations, declarations, worldCrises,
  secretObjectives, cityStates, chronicles, realm, currentPlayerName, currentTurn,
  myRole, onRefetch, entry,
}: Props) => {
  const [section, setSection] = useState<string>(entry?.section ?? "overview");
  useEffect(() => {
    if (entry) setSection(entry.section);
  }, [entry]);
  return (
    <div className="space-y-4 pb-20">
      <div className="flex items-center gap-2 py-1">
        <Shield className="h-5 w-5 text-illuminated" />
        <h2 className="text-lg font-display font-bold">Správa říše</h2>
      </div>

      <Tabs value={section} onValueChange={setSection} className="w-full">
        <TabsList aria-label="Správa říše" className="w-full justify-start bg-card border border-border h-auto p-1 gap-1 flex-wrap">
          <TabsTrigger value="overview" className="font-display text-xs gap-1">
            <Crown className="h-3 w-3" />Přehled
          </TabsTrigger>
          <TabsTrigger value="turn" className="font-display text-xs gap-1">
            <Clock className="h-3 w-3" />Kolo
          </TabsTrigger>
          <TabsTrigger value="population" className="font-display text-xs gap-1">
            <Users className="h-3 w-3" />Populace
          </TabsTrigger>
          <TabsTrigger value="diplomacy" className="font-display text-xs gap-1">
            <Feather className="h-3 w-3" />Diplomacie
          </TabsTrigger>
          <TabsTrigger value="trade" className="font-display text-xs gap-1">
            <ArrowLeftRight className="h-3 w-3" />Dohody
          </TabsTrigger>
          <TabsTrigger value="war" className="font-display text-xs gap-1">
            <Swords className="h-3 w-3" />Válka
          </TabsTrigger>
          <TabsTrigger value="civ" className="font-display text-xs gap-1">
            <Sparkles className="h-3 w-3" />Civilizace
          </TabsTrigger>
          <TabsTrigger value="decl" className="font-display text-xs gap-1">
            <Megaphone className="h-3 w-3" />Vyhlášení
          </TabsTrigger>
          <TabsTrigger value="obj" className="font-display text-xs gap-1">
            <Target className="h-3 w-3" />Cíle
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-3 space-y-4">
          <RealmDashboard
            sessionId={sessionId} currentPlayerName={currentPlayerName}
            currentTurn={currentTurn} myRole={myRole} cities={cities} realm={realm} onRefetch={onRefetch}
          />
          <TradeFlowExplorer sessionId={sessionId} currentTurn={currentTurn} cities={cities} playerName={currentPlayerName} />
        </TabsContent>

        <TabsContent value="population" className="mt-3">
          <RealmPopulationAnalytics sessionId={sessionId} currentTurn={currentTurn} currentPlayerName={currentPlayerName} cities={cities} realm={realm} />
        </TabsContent>

        <TabsContent value="turn" className="mt-3">
          <TurnProgressionPanel
            sessionId={sessionId} currentTurn={currentTurn} players={players}
            currentPlayerName={currentPlayerName} myRole={myRole} gameMode={session?.game_mode} onRefetch={onRefetch}
          />
        </TabsContent>

        <TabsContent value="trade" className="mt-3">
          <TradePanel
            sessionId={sessionId} currentPlayerName={currentPlayerName} currentTurn={currentTurn}
            myCities={cities.filter(c => c.owner_player === currentPlayerName)}
            allCities={cities} realm={realm} onRefetch={onRefetch}
            initialTargetId={entry?.section === "trade" ? entry.cityId : null}
          />
        </TabsContent>

        <TabsContent value="diplomacy" className="mt-3">
          <DiplomacyPanel sessionId={sessionId} players={players} cityStates={cityStates} currentPlayerName={currentPlayerName} gameMode={session?.game_mode} />
        </TabsContent>

        <TabsContent value="war" className="mt-3">
          <WarRoomPanel
            sessionId={sessionId}
            currentPlayerName={currentPlayerName}
            currentTurn={currentTurn}
            gameMode={session?.game_mode}
            cities={cities}
            militaryStacks={militaryStacks}
            events={events}
            players={players}
            worldCrises={worldCrises}
            onRefetch={onRefetch}
          />
        </TabsContent>

        <TabsContent value="civ" className="mt-3 space-y-4">
          <CivilizationDNA sessionId={sessionId} playerName={currentPlayerName} civilizations={civilizations} onRefetch={onRefetch} />
          <EntityTraitsPanel
            sessionId={sessionId} traits={entityTraits} cities={cities} events={events}
            players={players.map(p => p.player_name)} currentTurn={currentTurn} onRefetch={onRefetch}
          />
        </TabsContent>

        <TabsContent value="decl" className="mt-3">
          <DeclarationsPanel
            sessionId={sessionId} currentPlayerName={currentPlayerName}
            declarations={declarations} currentTurn={currentTurn}
            cities={cities} players={players} events={events} memories={memories}
            gameMode={session?.game_mode} onRefetch={onRefetch}
          />
        </TabsContent>

        <TabsContent value="obj" className="mt-3">
          <SecretObjectivesPanel
            sessionId={sessionId} currentPlayerName={currentPlayerName}
            secretObjectives={secretObjectives} currentTurn={currentTurn} onRefetch={onRefetch}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default RealmTab;
