import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Printer, Trash2, Plus, CheckCircle, XCircle, FileText, Building, ChevronLeft, ChevronRight, Pencil } from 'lucide-react';
import { generateAllFloorsPdf } from '../utils/generatePdf';

// --- COMPONENTS ---

const InputField = ({ label, value, onChange, placeholder, type = "text", className = "" }) => (
  <div className={`flex flex-col ${className}`}>
    <label className="text-xs font-bold text-gray-600 mb-1 uppercase tracking-wider">{label}</label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
      placeholder={placeholder}
    />
  </div>
);

// --- HELPERS ---

const generateId = () => Date.now().toString(36) + Math.random().toString(36).slice(2);

const createEmptyRows = (count) => Array(count).fill(null).map((_, i) => ({
  id: generateId(),
  n: i + 1,
  descrizione: '',
  modello: '',
  tipo: 'AC',
  classe: 'G',
  idn: '30',
  tempo: '',
  tastoProva: false,
  esito: ''
}));

const createDefaultSections = () => [
  { id: 'normale', title: 'SEZIONE NORMALE', rows: createEmptyRows(5) },
  { id: 'privilegiata', title: 'SEZIONE PRIVILEGIATA', rows: createEmptyRows(5) },
  { id: 'assoluta', title: 'SEZIONE ASSOLUTA', rows: createEmptyRows(5) }
];

const createDefaultHeaderData = (overrides = {}) => ({
  dataVerifica: new Date().toISOString().split('T')[0],
  semestre: '1° 2025',
  utente: 'U.L.S.S. 6 EUGANEA',
  blocco: '',
  piano: '',
  reparto: '',
  locale: '',
  codLocale: '',
  descrizioneQe: '',
  codiceQe: '',
  sezioneQe: 'Normale',
  tecnico: '',
  strumento: '',
  ...overrides
});

// --- MAIN APP ---

export default function DashboardDifferenziali() {
  // --- FLOOR STATE ---
  const [floors, setFloors] = useState(() => {
    const firstFloor = {
      id: generateId(),
      name: 'Piano 1',
      headerData: createDefaultHeaderData(),
      sections: createDefaultSections()
    };
    return [firstFloor];
  });
  const [activeFloorId, setActiveFloorId] = useState(() => floors[0]?.id ?? null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [editingFloorId, setEditingFloorId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [generating, setGenerating] = useState(false);

  // --- DERIVED STATE ---
  const activeFloor = floors.find(f => f.id === activeFloorId);
  const headerData = activeFloor?.headerData;
  const sections = activeFloor?.sections;

  // --- FLOOR MANAGEMENT ---
  const createFloor = useCallback(() => {
    const sharedFields = {};
    if (activeFloor) {
      // Copy shared fields from active floor
      sharedFields.dataVerifica = activeFloor.headerData.dataVerifica;
      sharedFields.semestre = activeFloor.headerData.semestre;
      sharedFields.utente = activeFloor.headerData.utente;
      sharedFields.blocco = activeFloor.headerData.blocco;
      sharedFields.tecnico = activeFloor.headerData.tecnico;
      sharedFields.strumento = activeFloor.headerData.strumento;
    }

    const newFloor = {
      id: generateId(),
      name: `Piano ${floors.length + 1}`,
      headerData: createDefaultHeaderData(sharedFields),
      sections: createDefaultSections()
    };

    setFloors(prev => [...prev, newFloor]);
    setActiveFloorId(newFloor.id);
  }, [activeFloor, floors.length]);

  const deleteFloor = useCallback((floorId) => {
    if (floors.length <= 1) return;
    if (!window.confirm('Eliminare questo piano e tutti i suoi dati?')) return;

    setFloors(prev => {
      const updated = prev.filter(f => f.id !== floorId);
      // If deleting the active floor, switch to another
      if (floorId === activeFloorId) {
        setActiveFloorId(updated[0]?.id ?? null);
      }
      return updated;
    });
  }, [floors.length, activeFloorId]);

  const startRenaming = useCallback((floorId, currentName) => {
    setEditingFloorId(floorId);
    setEditingName(currentName);
  }, []);

  const commitRename = useCallback(() => {
    if (editingFloorId && editingName.trim()) {
      setFloors(prev => prev.map(f =>
        f.id === editingFloorId ? { ...f, name: editingName.trim() } : f
      ));
    }
    setEditingFloorId(null);
    setEditingName('');
  }, [editingFloorId, editingName]);

  // --- DATA UPDATES (scoped to active floor) ---

  const updateHeader = (field, value) => {
    setFloors(prev => prev.map(f => {
      if (f.id !== activeFloorId) return f;
      return { ...f, headerData: { ...f.headerData, [field]: value } };
    }));
  };

  const updateRow = (sectionId, rowId, field, value) => {
    setFloors(prev => prev.map(f => {
      if (f.id !== activeFloorId) return f;
      return {
        ...f,
        sections: f.sections.map(sec => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            rows: sec.rows.map(row => {
              if (row.id !== rowId) return row;

              const updatedRow = { ...row, [field]: value };

              // AUTO-CALCULATION LOGIC
              if (field === 'tempo' || field === 'classe' || field === 'tastoProva') {
                const time = parseFloat(field === 'tempo' ? value : row.tempo);
                const classe = field === 'classe' ? value : row.classe;

                if (!isNaN(time) && field !== 'tastoProva') {
                  let limit = 300;
                  if (classe === 'S') limit = 500;
                  const tastoProva = field === 'tastoProva' ? value : row.tastoProva;
                  updatedRow.esito = (time <= limit && tastoProva) ? 'OK' : 'KO';
                } else if (field === 'tastoProva') {
                  if (row.tempo) {
                    if (value === false) {
                      updatedRow.esito = 'KO';
                    } else {
                      const timeVal = parseFloat(row.tempo);
                      if (!isNaN(timeVal)) {
                        let limit = 300;
                        if (row.classe === 'S') limit = 500;
                        updatedRow.esito = timeVal <= limit ? 'OK' : 'KO';
                      }
                    }
                  }
                }
              }
              return updatedRow;
            })
          };
        })
      };
    }));
  };

  const addRow = (sectionId) => {
    setFloors(prev => prev.map(f => {
      if (f.id !== activeFloorId) return f;
      return {
        ...f,
        sections: f.sections.map(sec => {
          if (sec.id !== sectionId) return sec;
          const lastN = sec.rows.length > 0 ? sec.rows[sec.rows.length - 1].n : 0;
          return {
            ...sec,
            rows: [...sec.rows, {
              id: generateId(),
              n: lastN + 1,
              descrizione: '',
              modello: '',
              tipo: 'AC',
              classe: 'G',
              idn: '30',
              tempo: '',
              tastoProva: false,
              esito: ''
            }]
          };
        })
      };
    }));
  };

  const removeRow = (sectionId, rowId) => {
    setFloors(prev => prev.map(f => {
      if (f.id !== activeFloorId) return f;
      return {
        ...f,
        sections: f.sections.map(sec => {
          if (sec.id !== sectionId) return sec;
          return { ...sec, rows: sec.rows.filter(r => r.id !== rowId) };
        })
      };
    }));
  };

  // Global Compliance Check (for active floor)
  const isGlobalCompliant = useMemo(() => {
    if (!sections) return false;
    let allOk = true;
    let hasMeasurements = false;

    sections.forEach(sec => {
      sec.rows.forEach(row => {
        if (row.tempo) {
          hasMeasurements = true;
          if (row.esito === 'KO' || row.tastoProva === false) allOk = false;
        }
      });
    });

    return hasMeasurements && allOk;
  }, [sections]);

  // --- RENDER HELPERS ---

  const getEsitoColor = (esito) => {
    if (esito === 'OK') return 'bg-green-100 text-green-800 font-bold border-green-300';
    if (esito === 'KO') return 'bg-red-100 text-red-800 font-bold border-red-300';
    return 'bg-gray-50';
  };

  if (!activeFloor || !headerData || !sections) return null;

  return (
    <div className="min-h-screen bg-gray-100 font-sans print:bg-white print:p-0">

      {/* TOOLBAR (Hidden in Print) */}
      <div className="mx-auto mb-0 flex flex-wrap justify-between items-center bg-white p-4 shadow print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <FileText className="text-blue-600" />
            Dashboard Verifiche Differenziali
          </h1>
          <p className="text-sm text-gray-500">Normativa CEI 64-8/7, V2, Art. 710.62f</p>
        </div>
        <div className="flex gap-3">
          <button
            disabled={generating}
            onClick={async () => {
              setGenerating(true);
              try {
                const blocco = headerData.blocco || 'blocco';
                const data = (headerData.dataVerifica || '').replace(/-/g, '');
                const filename = `Verifica_Differenziali_${blocco}_${data}.pdf`;
                await generateAllFloorsPdf(floors, filename);
              } finally {
                setGenerating(false);
              }
            }}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Printer size={18} /> {generating ? 'Generazione PDF...' : 'Salva PDF'}
          </button>
        </div>
      </div>

      {/* MAIN LAYOUT: Sidebar + Content */}
      <div className="flex print:block">

        {/* SIDEBAR (Hidden in Print) */}
        <div className={`print:hidden bg-white shadow-lg border-r border-gray-200 flex-shrink-0 transition-all duration-200 ${sidebarOpen ? 'w-64' : 'w-12'}`}>
          <div className="sticky top-0">
            {/* Sidebar Header */}
            <div className="flex items-center justify-between p-3 border-b border-gray-200 bg-gray-50">
              {sidebarOpen && (
                <div className="flex items-center gap-2 text-sm font-bold text-gray-700 uppercase tracking-wider">
                  <Building size={16} className="text-blue-600" />
                  Piani
                </div>
              )}
              <button
                onClick={() => setSidebarOpen(prev => !prev)}
                className="p-1 rounded hover:bg-gray-200 text-gray-500"
                title={sidebarOpen ? 'Comprimi sidebar' : 'Espandi sidebar'}
              >
                {sidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
              </button>
            </div>

            {sidebarOpen && (
              <>
                {/* Add Floor Button */}
                <div className="p-2 border-b border-gray-100">
                  <button
                    onClick={createFloor}
                    className="w-full flex items-center justify-center gap-2 text-sm text-blue-600 hover:bg-blue-50 py-2 px-3 rounded border border-dashed border-blue-300 transition"
                  >
                    <Plus size={14} /> Aggiungi Piano
                  </button>
                </div>

                {/* Floor List */}
                <div className="overflow-y-auto max-h-[calc(100vh-140px)]">
                  {floors.map((floor) => (
                    <div
                      key={floor.id}
                      className={`flex items-center gap-2 px-3 py-2 cursor-pointer border-b border-gray-100 group transition-colors ${
                        floor.id === activeFloorId
                          ? 'bg-blue-50 border-l-4 border-l-blue-600'
                          : 'hover:bg-gray-50 border-l-4 border-l-transparent'
                      }`}
                      onClick={() => setActiveFloorId(floor.id)}
                    >
                      <Building size={14} className={floor.id === activeFloorId ? 'text-blue-600' : 'text-gray-400'} />

                      {editingFloorId === floor.id ? (
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onBlur={commitRename}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename();
                            if (e.key === 'Escape') { setEditingFloorId(null); setEditingName(''); }
                          }}
                          className="flex-1 text-sm border border-blue-300 rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                        />
                      ) : (
                        <span className={`flex-1 text-sm truncate ${floor.id === activeFloorId ? 'font-semibold text-blue-800' : 'text-gray-700'}`}>
                          {floor.name}
                        </span>
                      )}

                      {/* Action buttons */}
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => { e.stopPropagation(); startRenaming(floor.id, floor.name); }}
                          className="p-1 rounded hover:bg-gray-200 text-gray-400 hover:text-blue-600"
                          title="Rinomina"
                        >
                          <Pencil size={12} />
                        </button>
                        {floors.length > 1 && (
                          <button
                            onClick={(e) => { e.stopPropagation(); deleteFloor(floor.id); }}
                            className="p-1 rounded hover:bg-gray-200 text-gray-400 hover:text-red-600"
                            title="Elimina piano"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* MAIN CONTENT */}
        <div className="flex-1 p-4 md:p-8 print:p-0">

          {/* DOCUMENT SHEET (A4 Simulation) */}
          <div className="max-w-[210mm] mx-auto bg-white shadow-xl min-h-[297mm] p-8 print:shadow-none print:w-full print:max-w-none print:p-0">

            {/* HEADER LOGO & TITLE */}
            <div className="flex justify-between items-start mb-6 border-b-2 border-blue-500 pb-4">
                <div className="w-1/3">
                     <div className="text-blue-500 font-bold text-lg uppercase tracking-wide leading-tight">
                        Regione del Veneto
                     </div>
                     <div className="text-4xl font-extrabold text-gray-800 flex items-center">
                        ULSS<span className="text-6xl mx-1">6</span>
                     </div>
                     <div className="text-gray-500 tracking-[0.2em] text-sm">EUGANEA</div>
                </div>
                <div className="w-2/3 text-right">
                    <h2 className="text-xl font-bold text-gray-800">Verifica Protezioni Differenziali</h2>
                    <p className="text-sm text-gray-600">(CEI 64-8/7, V2, Art. 710.62f)</p>
                    <div className="mt-2 text-sm font-semibold bg-blue-50 inline-block px-3 py-1 rounded border border-blue-200">
                        CONTROLLO ANNUALE
                    </div>
                </div>
            </div>

            {/* GENERAL INFO FORM */}
            <div className="grid grid-cols-4 gap-4 mb-6 bg-gray-50 p-4 rounded border border-gray-200 print:bg-transparent print:border-none print:p-0">
                <InputField label="Data Verifica" type="date" value={headerData.dataVerifica} onChange={(v) => updateHeader('dataVerifica', v)} />
                <InputField label="Semestre Rif." value={headerData.semestre} onChange={(v) => updateHeader('semestre', v)} />
                <InputField label="Utente" value={headerData.utente} onChange={(v) => updateHeader('utente', v)} className="col-span-2" />

                <InputField label="Blocco" value={headerData.blocco} onChange={(v) => updateHeader('blocco', v)} />
                <InputField label="Piano" value={headerData.piano} onChange={(v) => updateHeader('piano', v)} />
                <InputField label="Reparto" value={headerData.reparto} onChange={(v) => updateHeader('reparto', v)} />
                <InputField label="Locale" value={headerData.locale} onChange={(v) => updateHeader('locale', v)} />

                <InputField label="Cod. Locale" value={headerData.codLocale} onChange={(v) => updateHeader('codLocale', v)} />
                <InputField label="Descrizione QE" value={headerData.descrizioneQe} onChange={(v) => updateHeader('descrizioneQe', v)} />
                <InputField label="Codice QE" value={headerData.codiceQe} onChange={(v) => updateHeader('codiceQe', v)} />

                <div className="flex flex-col">
                    <label className="text-xs font-bold text-gray-600 mb-1 uppercase tracking-wider">Sezione QE</label>
                    <div className="flex gap-2 flex-wrap text-xs items-center h-full">
                        {['Normale', 'Privilegiata', 'UPS', 'G.S.'].map(type => (
                            <label key={type} className="flex items-center gap-1 cursor-pointer">
                                <input
                                    type="radio"
                                    name="sezioneQe"
                                    checked={headerData.sezioneQe === type}
                                    onChange={() => updateHeader('sezioneQe', type)}
                                    className="accent-blue-600"
                                />
                                {type}
                            </label>
                        ))}
                    </div>
                </div>
            </div>

            {/* MEASUREMENTS TABLE */}
            <div className="mb-6">
                <h3 className="text-lg font-bold text-gray-800 mb-2 border-b border-gray-300">MISURE EFFETTUATE</h3>

                <table className="w-full text-xs text-left border-collapse border border-gray-300">
                    <thead>
                        <tr className="bg-blue-600 text-white text-center print:bg-gray-200 print:text-black">
                            <th className="p-1 border border-gray-300 w-8">N.</th>
                            <th className="p-1 border border-gray-300">Descrizione Circuito / Utilizzo</th>
                            <th className="p-1 border border-gray-300 w-24">Modello Int.</th>
                            <th className="p-1 border border-gray-300 w-16">Tipo</th>
                            <th className="p-1 border border-gray-300 w-16">Classe</th>
                            <th className="p-1 border border-gray-300 w-16">I&#916;n [mA]</th>
                            <th className="p-1 border border-gray-300 w-20">Tempo [ms]</th>
                            <th className="p-1 border border-gray-300 w-12">Tasto</th>
                            <th className="p-1 border border-gray-300 w-20">Esito</th>
                            <th className="p-1 border border-gray-300 w-8 print:hidden"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {sections.map((section) => (
                            <React.Fragment key={section.id}>
                                {/* Section Header */}
                                <tr className="bg-gray-100 font-bold print:bg-gray-100">
                                    <td colSpan="10" className="p-2 border border-gray-300 uppercase text-center tracking-widest text-gray-700">
                                        {section.title}
                                    </td>
                                </tr>

                                {/* Rows */}
                                {section.rows.map((row) => (
                                    <tr key={row.id} className="hover:bg-gray-50">
                                        <td className="p-1 border border-gray-300 text-center">{row.n}</td>
                                        <td className="p-1 border border-gray-300">
                                            <input
                                                type="text"
                                                className="w-full bg-transparent focus:outline-none"
                                                value={row.descrizione}
                                                onChange={(e) => updateRow(section.id, row.id, 'descrizione', e.target.value)}
                                            />
                                        </td>
                                        <td className="p-1 border border-gray-300">
                                            <input
                                                type="text"
                                                className="w-full bg-transparent focus:outline-none text-center"
                                                value={row.modello}
                                                onChange={(e) => updateRow(section.id, row.id, 'modello', e.target.value)}
                                            />
                                        </td>
                                        <td className="p-1 border border-gray-300 text-center">
                                            <select
                                                className="bg-transparent focus:outline-none w-full text-center appearance-none"
                                                value={row.tipo}
                                                onChange={(e) => updateRow(section.id, row.id, 'tipo', e.target.value)}
                                            >
                                                <option value="AC">AC</option>
                                                <option value="A">A</option>
                                                <option value="B">B</option>
                                                <option value="F">F</option>
                                            </select>
                                        </td>
                                        <td className="p-1 border border-gray-300 text-center">
                                            <select
                                                className="bg-transparent focus:outline-none w-full text-center appearance-none"
                                                value={row.classe}
                                                onChange={(e) => updateRow(section.id, row.id, 'classe', e.target.value)}
                                            >
                                                <option value="G">G (Gen)</option>
                                                <option value="S">S (Sel)</option>
                                                <option value="R">R (Reg)</option>
                                            </select>
                                        </td>
                                        <td className="p-1 border border-gray-300">
                                            <input
                                                type="number"
                                                className="w-full bg-transparent focus:outline-none text-center"
                                                value={row.idn}
                                                onChange={(e) => updateRow(section.id, row.id, 'idn', e.target.value)}
                                            />
                                        </td>
                                        <td className="p-1 border border-gray-300">
                                            <input
                                                type="number"
                                                placeholder="ms"
                                                className="w-full bg-transparent focus:outline-none text-center font-mono"
                                                value={row.tempo}
                                                onChange={(e) => updateRow(section.id, row.id, 'tempo', e.target.value)}
                                            />
                                        </td>
                                        <td className="p-1 border border-gray-300 text-center align-middle">
                                            <input
                                                type="checkbox"
                                                className="h-4 w-4 text-blue-600 rounded"
                                                checked={row.tastoProva}
                                                onChange={(e) => updateRow(section.id, row.id, 'tastoProva', e.target.checked)}
                                            />
                                        </td>
                                        <td className={`p-1 border border-gray-300 text-center text-[10px] ${getEsitoColor(row.esito)}`}>
                                            {row.esito === 'OK' && <span className="flex items-center justify-center gap-1"><CheckCircle size={10}/> Conf.</span>}
                                            {row.esito === 'KO' && <span className="flex items-center justify-center gap-1"><XCircle size={10}/> Non Conf.</span>}
                                        </td>
                                        <td className="p-1 border border-gray-300 text-center print:hidden">
                                            <button
                                                onClick={() => removeRow(section.id, row.id)}
                                                className="text-red-400 hover:text-red-600"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                <tr className="print:hidden">
                                    <td colSpan="10" className="p-1 border border-dashed border-gray-300 text-center">
                                        <button
                                            onClick={() => addRow(section.id)}
                                            className="text-blue-500 text-xs flex items-center justify-center w-full gap-1 hover:bg-blue-50 py-1"
                                        >
                                            <Plus size={12} /> Aggiungi Riga
                                        </button>
                                    </td>
                                </tr>
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* LEGEND & FOOTER */}
            <div className="grid grid-cols-2 gap-8 text-xs mt-8 page-break-inside-avoid">
                <div>
                    <h4 className="font-bold border-b border-gray-400 mb-2">LEGENDA CLASSI</h4>
                    <ul className="space-y-1 text-gray-700">
                        <li><span className="font-bold">G:</span> Generale (Istantaneo)</li>
                        <li><span className="font-bold">S:</span> Selettivo (Ritardato)</li>
                        <li><span className="font-bold">R:</span> Regolabile</li>
                    </ul>

                    <h4 className="font-bold border-b border-gray-400 mb-2 mt-4">LIMITI NORMATIVI (CEI 64-8)</h4>
                    <ul className="space-y-1 text-gray-700">
                        <li className="flex justify-between">
                            <span>Generale (Idn):</span>
                            <span className="font-mono bg-yellow-100 px-1">Max 300 ms</span>
                        </li>
                        <li className="flex justify-between">
                            <span>Selettivo (Idn):</span>
                            <span className="font-mono bg-yellow-100 px-1">Max 500 ms</span>
                        </li>
                    </ul>
                </div>

                <div className="border-2 border-gray-300 p-4 rounded bg-gray-50 print:bg-white print:border-black">
                    <h4 className="font-bold text-center text-sm mb-4 uppercase">Esito Verifica Quadro</h4>

                    <div className="flex justify-center gap-8 mb-6">
                        <div className={`flex items-center gap-2 px-4 py-2 rounded border ${isGlobalCompliant ? 'bg-green-100 border-green-500 font-bold' : 'opacity-50'}`}>
                            {isGlobalCompliant ? <CheckCircle className="text-green-600"/> : <div className="w-5 h-5 border rounded-full border-gray-400"></div>}
                            CONFORME
                        </div>
                        <div className={`flex items-center gap-2 px-4 py-2 rounded border ${!isGlobalCompliant ? 'bg-red-100 border-red-500 font-bold' : 'opacity-50'}`}>
                            {!isGlobalCompliant ? <XCircle className="text-red-600"/> : <div className="w-5 h-5 border rounded-full border-gray-400"></div>}
                            NON CONFORME
                        </div>
                    </div>

                    <div className="space-y-4">
                        <InputField
                            label="Tecnico Verificatore"
                            value={headerData.tecnico}
                            onChange={(v) => updateHeader('tecnico', v)}
                            placeholder="Nome e Cognome"
                        />
                        <InputField
                            label="Strumento Usato"
                            value={headerData.strumento}
                            onChange={(v) => updateHeader('strumento', v)}
                            placeholder="Modello / Seriale"
                        />

                        <div className="mt-8 pt-4 border-t border-black border-dashed">
                            <p className="text-center text-gray-500 italic">Firma del Tecnico</p>
                        </div>
                    </div>
                </div>
            </div>

          </div>
        </div>
      </div>

      {/* PRINT STYLES INJECTION */}
      <style>{`
        @media print {
            body { background: white; }
            @page { margin: 10mm; size: A4; }
            .no-print { display: none !important; }
        }
      `}</style>
    </div>
  );
}
