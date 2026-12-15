import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  Download,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Industry40State,
  MachineStatus,
  MachineTelemetryNode,
  MachineZone,
  SensorProtocol,
  SensorReading,
  TelemetryAlert,
} from '../types/app';

interface Industry40ViewProps {
  state: Industry40State;
  onChangeState: (next: Industry40State) => void;
  onResetState: () => void;
}

const STATUS_META: Record<
  MachineStatus,
  { label: string; textCls: string; bgCls: string; borderCls: string }
> = {
  running: {
    label: 'En marche',
    textCls: 'text-emerald-900',
    bgCls: 'bg-emerald-100',
    borderCls: 'border-emerald-300',
  },
  warning: {
    label: 'Seuil alerte',
    textCls: 'text-amber-950',
    bgCls: 'bg-amber-100',
    borderCls: 'border-amber-400',
  },
  idle: {
    label: 'En attente',
    textCls: 'text-slate-800',
    bgCls: 'bg-slate-200',
    borderCls: 'border-slate-300',
  },
  maintenance: {
    label: 'Maintenance',
    textCls: 'text-red-900',
    bgCls: 'bg-red-100',
    borderCls: 'border-red-300',
  },
};

const ZONES: ('Toutes' | MachineZone)[] = [
  'Toutes',
  'Usinage CNC',
  'Bancs & Tests',
  'Utilitaires',
];

function Sparkline({
  values,
  minLimit,
  maxLimit,
  isOutOfRange,
}: {
  values: number[];
  minLimit: number;
  maxLimit: number;
  isOutOfRange: boolean;
}) {
  const w = 140;
  const h = 34;
  const minV = Math.min(...values, minLimit);
  const maxV = Math.max(...values, maxLimit);
  const span = maxV - minV || 1;

  const pts = values
    .map((v, i) => {
      const x = values.length > 1 ? (i / (values.length - 1)) * w : w / 2;
      const y = h - 4 - ((v - minV) / span) * (h - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="overflow-visible shrink-0"
      aria-hidden="true"
    >
      <rect
        x={0}
        y={2}
        width={w}
        height={h - 4}
        rx={4}
        className="fill-slate-100 stroke-slate-200"
        strokeWidth={1}
      />
      <polyline
        fill="none"
        stroke={isOutOfRange ? '#D97706' : '#0284C7'}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

function stepTelemetry(prev: Industry40State): Industry40State {
  const nowStr = new Date().toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const newAlerts: TelemetryAlert[] = [];

  const nextMachines = prev.machines.map((m) => {
    if (m.status === 'maintenance') return m;
    const isIdle = m.status === 'idle';
    let hasWarning = false;

    const nextSensors = m.sensors.map((s) => {
      const span = Math.max(0.1, Math.abs(s.maxLimit - s.minLimit));
      const jitter = (Math.random() - 0.49) * span * (isIdle ? 0.01 : 0.045);
      // Slight mean reversion toward current nominal unless warning demo
      const pull = (s.nominal - s.value) * 0.12;
      const rawNext = s.value + jitter + pull;
      const decimals = Math.abs(s.nominal) >= 100 ? 1 : 2;
      const nextVal = Number(rawNext.toFixed(decimals));
      const nextHist = [...s.history.slice(-19), nextVal];

      if (nextVal < s.minLimit || nextVal > s.maxLimit) {
        hasWarning = true;
        const alreadyOpen = prev.alerts.some(
          (a) => !a.acknowledged && a.machineId === m.id && a.sensorLabel === s.label
        );
        if (!alreadyOpen) {
          newAlerts.push({
            id: `al-${Date.now()}-${s.id}`,
            machineId: m.id,
            machineName: m.name,
            sensorLabel: s.label,
            message: `Hors plage [${s.minLimit}–${s.maxLimit} ${s.unit}] : ${nextVal} ${s.unit}`,
            severity: 'warning',
            timestamp: nowStr,
            acknowledged: false,
          });
        }
      }
      return { ...s, value: nextVal, history: nextHist };
    });

    const nextStatus: MachineStatus =
      m.status === 'idle' ? 'idle' : hasWarning ? 'warning' : 'running';

    return {
      ...m,
      status: nextStatus,
      cycleCount: m.status === 'running' && m.cycleCount > 0 ? m.cycleCount + 1 : m.cycleCount,
      sensors: nextSensors,
    };
  });

  return {
    ...prev,
    machines: nextMachines,
    alerts: [...newAlerts, ...prev.alerts].slice(0, 25),
  };
}

export function Industry40View({
  state,
  onChangeState,
  onResetState,
}: Industry40ViewProps) {
  const [zoneFilter, setZoneFilter] = useState<'Toutes' | MachineZone>('Toutes');
  const [search, setSearch] = useState('');
  const [selectedMachineId, setSelectedMachineId] = useState<string>(
    state.machines[0]?.id ?? ''
  );

  // Add Machine Modal
  const [showAddMachine, setShowAddMachine] = useState(false);
  const [newMachineCode, setNewMachineCode] = useState('PRESS-09');
  const [newMachineName, setNewMachineName] = useState('');
  const [newMachineZone, setNewMachineZone] = useState<MachineZone>('Bancs & Tests');
  const [newMachineNote, setNewMachineNote] = useState('');

  // Add Sensor Inline Form
  const [showAddSensor, setShowAddSensor] = useState(false);
  const [sensorLabel, setSensorLabel] = useState('');
  const [sensorUnit, setSensorUnit] = useState('°C');
  const [sensorProto, setSensorProto] = useState<SensorProtocol>('OPC-UA');
  const [sensorAddr, setSensorAddr] = useState('ns=2;s=Sensor.Value');
  const [sensorNominal, setSensorNominal] = useState('45');
  const [sensorMin, setSensorMin] = useState('15');
  const [sensorMax, setSensorMax] = useState('70');

  useEffect(() => {
    if (!state.liveEnabled) return;
    const ms = Math.max(1500, (state.pollIntervalSec || 3) * 1000);
    const timer = window.setInterval(() => {
      onChangeState(stepTelemetry(state));
    }, ms);
    return () => window.clearInterval(timer);
  }, [state, onChangeState]);

  const filteredMachines = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.machines.filter((m) => {
      if (zoneFilter !== 'Toutes' && m.zone !== zoneFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.operatorOrNote.toLowerCase().includes(q) ||
        m.sensors.some((s) => s.label.toLowerCase().includes(q))
      );
    });
  }, [state.machines, zoneFilter, search]);

  const selectedMachine =
    state.machines.find((m) => m.id === selectedMachineId) ??
    filteredMachines[0] ??
    state.machines[0] ??
    null;

  const totalSensors = state.machines.reduce((acc, m) => acc + m.sensors.length, 0);
  const runningCount = state.machines.filter(
    (m) => m.status === 'running' || m.status === 'warning'
  ).length;
  const avgOee = state.machines.length
    ? state.machines.reduce((acc, m) => acc + m.oeePct, 0) / state.machines.length
    : 0;
  const totalPowerKw = state.machines
    .filter((m) => m.zone !== 'Utilitaires')
    .reduce((acc, m) => acc + m.powerKw, 0);
  const activeAlerts = state.alerts.filter((a) => !a.acknowledged);

  const handleToggleLive = () => {
    onChangeState({ ...state, liveEnabled: !state.liveEnabled });
  };

  const handleManualTick = () => {
    onChangeState(stepTelemetry(state));
  };

  const handleMachineStatusChange = (machineId: string, status: MachineStatus) => {
    onChangeState({
      ...state,
      machines: state.machines.map((m) => (m.id === machineId ? { ...m, status } : m)),
    });
  };

  const handleAddMachine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMachineName.trim()) return;
    const id = `m-${Date.now()}`;
    const node: MachineTelemetryNode = {
      id,
      code: newMachineCode.trim() || `EQ-${state.machines.length + 1}`,
      name: newMachineName.trim(),
      zone: newMachineZone,
      status: 'running',
      oeePct: 88.0,
      powerKw: 8.5,
      cycleCount: 0,
      operatorOrNote: newMachineNote.trim() || 'Équipement ajouté — prêt pour liaison capteurs',
      sensors: [
        {
          id: `s-${Date.now()}`,
          label: 'Température principale',
          unit: '°C',
          protocol: 'OPC-UA',
          address: `ns=2;s=${newMachineCode.trim() || 'EQ'}.Temp`,
          value: 38.0,
          nominal: 38.0,
          minLimit: 15,
          maxLimit: 65,
          history: [37.8, 38.1, 37.9, 38.0, 38.2, 38.0],
        },
      ],
    };
    onChangeState({ ...state, machines: [...state.machines, node] });
    setSelectedMachineId(id);
    setNewMachineName('');
    setNewMachineNote('');
    setShowAddMachine(false);
  };

  const handleAddSensor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMachine || !sensorLabel.trim()) return;
    const nom = parseFloat(sensorNominal.replace(',', '.')) || 0;
    const minL = parseFloat(sensorMin.replace(',', '.')) || 0;
    const maxL = parseFloat(sensorMax.replace(',', '.')) || nom + 20;

    const sensor: SensorReading = {
      id: `s-${Date.now()}`,
      label: sensorLabel.trim(),
      unit: sensorUnit.trim() || 'u',
      protocol: sensorProto,
      address: sensorAddr.trim() || 'tag/sensor',
      value: nom,
      nominal: nom,
      minLimit: minL,
      maxLimit: maxL,
      history: [nom, nom, nom, nom, nom, nom],
    };

    onChangeState({
      ...state,
      machines: state.machines.map((m) =>
        m.id === selectedMachine.id ? { ...m, sensors: [...m.sensors, sensor] } : m
      ),
    });
    setSensorLabel('');
    setShowAddSensor(false);
  };

  const handleDeleteSensor = (machineId: string, sensorId: string) => {
    onChangeState({
      ...state,
      machines: state.machines.map((m) =>
        m.id === machineId
          ? { ...m, sensors: m.sensors.filter((s) => s.id !== sensorId) }
          : m
      ),
    });
  };

  const handleTriggerTestAlert = (machineId: string, sensor: SensorReading) => {
    const spikeVal = Number((sensor.maxLimit + Math.max(1, Math.abs(sensor.maxLimit) * 0.08)).toFixed(2));
    const nowStr = new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const mName = state.machines.find((m) => m.id === machineId)?.name ?? '';
    const alert: TelemetryAlert = {
      id: `al-${Date.now()}`,
      machineId,
      machineName: mName,
      sensorLabel: sensor.label,
      message: `Test dépassement seuil max (${sensor.maxLimit} ${sensor.unit}) : ${spikeVal} ${sensor.unit}`,
      severity: 'warning',
      timestamp: nowStr,
      acknowledged: false,
    };

    onChangeState({
      ...state,
      machines: state.machines.map((m) =>
        m.id === machineId
          ? {
              ...m,
              status: 'warning',
              sensors: m.sensors.map((s) =>
                s.id === sensor.id
                  ? { ...s, value: spikeVal, history: [...s.history.slice(-19), spikeVal] }
                  : s
              ),
            }
          : m
      ),
      alerts: [alert, ...state.alerts].slice(0, 25),
    });
  };

  const handleAckAlert = (alertId: string) => {
    onChangeState({
      ...state,
      alerts: state.alerts.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a)),
    });
  };

  const handleExportConfig = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hotrunner-industrie40-capteurs-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      {/* Header & Live SCADA Controls */}
      <div className="bg-[#0B192C] text-white rounded-2xl border border-slate-800 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold text-emerald-400">
            Supervision IIoT Atelier Méry · OPC-UA · MQTT · Modbus TCP · MTConnect
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Industrie 4.0 · Parc Machines &amp; Capteurs
          </h1>
          <p className="text-xs text-slate-300">
            Base de supervision rapide : ajoutez vos équipements, connecteurs et seuils d’alarme à tout moment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleLive}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              state.liveEnabled
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
            }`}
          >
            {state.liveEnabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{state.liveEnabled ? 'Télémétrie live (3 s)' : 'Acquisition en pause'}</span>
          </button>

          <button
            type="button"
            onClick={handleManualTick}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Relever</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddMachine(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Machine / Zone</span>
          </button>

          <button
            type="button"
            onClick={handleExportConfig}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Exporter topologie capteurs JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">JSON</span>
          </button>

          <button
            type="button"
            onClick={onResetState}
            className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-bold text-slate-300 hover:text-white bg-slate-900 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Réinitialiser données usine par défaut"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white border border-slate-300 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-bold text-slate-600">Machines actives</p>
          <p className="text-2xl font-extrabold font-mono tabular-nums text-emerald-700 mt-1">
            {runningCount} <span className="text-sm text-slate-500">/ {state.machines.length}</span>
          </p>
        </div>
        <div className="bg-white border border-slate-300 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-bold text-slate-600">TRS / OEE moyen</p>
          <p className="text-2xl font-extrabold font-mono tabular-nums text-[#0B192C] mt-1">
            {avgOee.toFixed(1)} %
          </p>
        </div>
        <div className="bg-white border border-slate-300 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-bold text-slate-600">Puissance production</p>
          <p className="text-2xl font-extrabold font-mono tabular-nums text-sky-800 mt-1">
            {totalPowerKw.toFixed(1)} <span className="text-sm font-bold">kW</span>
          </p>
        </div>
        <div className="bg-white border border-slate-300 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-bold text-slate-600">Capteurs connectés</p>
          <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-950 mt-1">
            {totalSensors}
          </p>
        </div>
        <div className="bg-white border border-slate-300 rounded-xl p-4 shadow-xs col-span-2 sm:col-span-1">
          <p className="text-xs font-bold text-slate-600">Alertes seuils actives</p>
          <p
            className={`text-2xl font-extrabold font-mono tabular-nums mt-1 ${
              activeAlerts.length > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {activeAlerts.length}
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-300/75 border border-slate-300 rounded-xl overflow-x-auto">
          {ZONES.map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZoneFilter(z)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                zoneFilter === z
                  ? 'bg-[#0B192C] text-white shadow-xs'
                  : 'text-slate-800 hover:bg-white/70'
              }`}
            >
              {z}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher machine ou capteur..."
            className="w-full pl-9 pr-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-700"
          />
        </div>
      </div>

      {/* Main 2-Pane SCADA Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Machine Cards Grid */}
        <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMachines.map((m) => {
            const meta = STATUS_META[m.status];
            const isSelected = selectedMachine?.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMachineId(m.id)}
                className={`text-left bg-white rounded-xl border overflow-hidden transition-all cursor-pointer shadow-xs flex flex-col justify-between ${
                  isSelected
                    ? 'border-sky-700 ring-2 ring-sky-600/25'
                    : 'border-slate-300 hover:border-slate-400'
                }`}
              >
                <div>
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {m.imageUrl ? (
                        <img
                          src={m.imageUrl}
                          alt={m.name}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-md object-cover border border-slate-300 shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-md bg-[#0B192C] text-white flex items-center justify-center shrink-0">
                          <Activity className="w-4 h-4 text-sky-400" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono font-bold text-slate-600">
                          {m.code} · {m.zone}
                        </p>
                        <h2 className="text-sm font-extrabold text-slate-950 truncate">{m.name}</h2>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 text-[11px] font-bold rounded border whitespace-nowrap shrink-0 ${meta.bgCls} ${meta.textCls} ${meta.borderCls}`}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <div className="p-4 space-y-3">
                    <p className="text-xs text-slate-700 line-clamp-1">{m.operatorOrNote}</p>

                    <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                      <div>
                        <p className="text-[10px] font-semibold text-slate-500">TRS / OEE</p>
                        <p className="font-mono font-extrabold tabular-nums text-slate-950">
                          {m.oeePct.toFixed(1)} %
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold text-slate-500">Puissance</p>
                        <p className="font-mono font-extrabold tabular-nums text-sky-800">
                          {m.powerKw.toFixed(1)} kW
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold text-slate-500">Capteurs</p>
                        <p className="font-mono font-extrabold tabular-nums text-slate-950">
                          {m.sensors.length}
                        </p>
                      </div>
                    </div>

                    {/* Top 2 Sensors Quick Readout */}
                    <div className="space-y-1.5">
                      {m.sensors.slice(0, 2).map((s) => {
                        const out = s.value < s.minLimit || s.value > s.maxLimit;
                        return (
                          <div
                            key={s.id}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="text-slate-600 truncate">{s.label}</span>
                            <span
                              className={`font-mono font-bold tabular-nums whitespace-nowrap shrink-0 ${
                                out ? 'text-amber-700' : 'text-slate-950'
                              }`}
                            >
                              {s.value} {s.unit}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Selected Machine Inspector & Alert Journal */}
        <div className="lg:col-span-5 space-y-5">
          {selectedMachine && (
            <div className="bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs">
              <div className="px-4 py-3.5 bg-[#0B192C] text-white flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-sky-400">
                    {selectedMachine.code} · {selectedMachine.zone}
                  </p>
                  <h2 className="text-base font-extrabold text-white truncate">
                    {selectedMachine.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddSensor((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Capteur</span>
                </button>
              </div>

              {/* Status quick switcher */}
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-700">État machine :</span>
                <div className="flex items-center gap-1 overflow-x-auto">
                  {(['running', 'warning', 'idle', 'maintenance'] as MachineStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleMachineStatusChange(selectedMachine.id, st)}
                      className={`px-2 py-1 text-[11px] font-bold rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedMachine.status === st
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {STATUS_META[st].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Inline Add Sensor Form */}
              {showAddSensor && (
                <form
                  onSubmit={handleAddSensor}
                  className="p-4 bg-sky-50 border-b border-sky-200 space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-extrabold text-slate-950">
                      Nouveau capteur sur {selectedMachine.name}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAddSensor(false)}
                      className="text-slate-600 hover:text-slate-950 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      value={sensorLabel}
                      onChange={(e) => setSensorLabel(e.target.value)}
                      placeholder="Nom capteur (ex: Pression huile)"
                      className="col-span-2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-medium text-slate-900"
                    />
                    <input
                      type="text"
                      value={sensorUnit}
                      onChange={(e) => setSensorUnit(e.target.value)}
                      placeholder="Unité (°C, bar, mm/s)"
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-slate-900"
                    />
                    <select
                      value={sensorProto}
                      onChange={(e) => setSensorProto(e.target.value as SensorProtocol)}
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900"
                    >
                      <option value="OPC-UA">OPC-UA</option>
                      <option value="MQTT">MQTT</option>
                      <option value="Modbus TCP">Modbus TCP</option>
                      <option value="MTConnect">MTConnect</option>
                    </select>
                    <input
                      type="text"
                      value={sensorAddr}
                      onChange={(e) => setSensorAddr(e.target.value)}
                      placeholder="Topic / NodeId"
                      className="col-span-2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-[11px] text-slate-900"
                    />
                    <input
                      type="number"
                      step="any"
                      value={sensorNominal}
                      onChange={(e) => setSensorNominal(e.target.value)}
                      placeholder="Nominal"
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-slate-900"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="number"
                        step="any"
                        value={sensorMin}
                        onChange={(e) => setSensorMin(e.target.value)}
                        placeholder="Min"
                        className="px-2 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-slate-900"
                      />
                      <input
                        type="number"
                        step="any"
                        value={sensorMax}
                        onChange={(e) => setSensorMax(e.target.value)}
                        placeholder="Max"
                        className="px-2 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-slate-900"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg transition-colors cursor-pointer"
                  >
                    Ajouter le capteur
                  </button>
                </form>
              )}

              {/* Sensor Telemetry List with Sparklines */}
              <div className="divide-y divide-slate-200">
                {selectedMachine.sensors.map((s) => {
                  const out = s.value < s.minLimit || s.value > s.maxLimit;
                  return (
                    <div key={s.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-950">{s.label}</p>
                          <p className="text-[11px] font-mono text-slate-500 truncate">
                            {s.protocol} · {s.address}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <p
                            className={`text-base font-extrabold font-mono tabular-nums ${
                              out ? 'text-amber-700' : 'text-[#0B192C]'
                            }`}
                          >
                            {s.value} <span className="text-xs font-bold">{s.unit}</span>
                          </p>
                          <p className="text-[10px] font-mono text-slate-500">
                            Seuil [{s.minLimit} – {s.maxLimit}]
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <Sparkline
                          values={s.history}
                          minLimit={s.minLimit}
                          maxLimit={s.maxLimit}
                          isOutOfRange={out}
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleTriggerTestAlert(selectedMachine.id, s)}
                            className="px-2 py-1 text-[10px] font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded cursor-pointer whitespace-nowrap shrink-0"
                            title="Simuler dépassement de seuil"
                          >
                            Tester alerte
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSensor(selectedMachine.id, s.id)}
                            className="p-1 text-slate-400 hover:text-red-700 rounded cursor-pointer"
                            aria-label="Supprimer capteur"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Alert Journal */}
          <div className="bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs">
            <div className="px-4 py-3 bg-slate-100 border-b border-slate-300 flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-slate-950 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Journal des seuils &amp; alertes capteurs</span>
              </h3>
              <span className="text-[11px] font-mono font-bold text-slate-600">
                {activeAlerts.length} active{activeAlerts.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="divide-y divide-slate-200 max-h-64 overflow-y-auto">
              {state.alerts.length === 0 ? (
                <div className="p-4 text-xs text-slate-600">
                  Aucune alerte enregistrée — tous les capteurs sont nominaux.
                </div>
              ) : (
                state.alerts.map((al) => (
                  <div
                    key={al.id}
                    className={`px-4 py-3 flex items-start justify-between gap-3 text-xs ${
                      al.acknowledged ? 'bg-slate-50 opacity-70' : 'bg-amber-50/50'
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-extrabold text-slate-950">
                        {al.machineName} · {al.sensorLabel}
                      </p>
                      <p className="text-slate-700">{al.message}</p>
                      <p className="text-[10px] font-mono text-slate-500">{al.timestamp}</p>
                    </div>
                    {!al.acknowledged && (
                      <button
                        type="button"
                        onClick={() => handleAckAlert(al.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 rounded whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Acquitter</span>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add Machine Modal */}
      {showAddMachine && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAddMachine(false)}
        >
          <div
            className="bg-white border border-slate-300 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#0B192C] text-white flex items-center justify-between">
              <h2 className="text-base font-extrabold">Ajouter une machine ou zone capteurs</h2>
              <button
                type="button"
                onClick={() => setShowAddMachine(false)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddMachine} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Code</label>
                  <input
                    type="text"
                    value={newMachineCode}
                    onChange={(e) => setNewMachineCode(e.target.value)}
                    className="w-full px-3 py-2 font-mono font-bold bg-slate-50 border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Zone</label>
                  <select
                    value={newMachineZone}
                    onChange={(e) => setNewMachineZone(e.target.value as MachineZone)}
                    className="w-full px-3 py-2 font-bold bg-slate-50 border border-slate-300 rounded-lg"
                  >
                    <option value="Usinage CNC">Usinage CNC</option>
                    <option value="Bancs & Tests">Bancs &amp; Tests</option>
                    <option value="Utilitaires">Utilitaires</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nom de l’équipement</label>
                <input
                  type="text"
                  required
                  value={newMachineName}
                  onChange={(e) => setNewMachineName(e.target.value)}
                  placeholder="Ex: Presse Injection 350T / Groupe Froid"
                  className="w-full px-3 py-2 font-medium bg-slate-50 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description / Poste</label>
                <input
                  type="text"
                  value={newMachineNote}
                  onChange={(e) => setNewMachineNote(e.target.value)}
                  placeholder="Ex: Suivi température moule & pression hydraulique"
                  className="w-full px-3 py-2 font-medium bg-slate-50 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddMachine(false)}
                  className="px-4 py-2 font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg cursor-pointer"
                >
                  Créer l’équipement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
