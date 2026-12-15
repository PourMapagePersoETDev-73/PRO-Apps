export type SwActionKind =
  | 'launch'
  | 'open_file'
  | 'update_dimension'
  | 'create_assembly'
  | 'create_part';

export interface SwBridgePayload {
  action: SwActionKind;
  filePath?: string;
  dimensionName?: string;
  dimensionValueMm?: number;
  partType?: 'nozzle_body' | 'manifold_plate';
  nozzleLetter: 'A' | 'B' | 'C' | 'D';
  drops: 1 | 2 | 4 | 8;
  nozzleLengthMm: number;
  outerDiamMm: number;
  boreDiamMm: number;
  pitchXMm: number;
  pitchZMm: number;
  partOutputPath?: string;
}

export interface SwBridgeStatus {
  online: boolean;
  solidworksRunning?: boolean;
  version?: string;
  message: string;
}

export interface SwBridgeActionResult {
  ok: boolean;
  agentReached: boolean;
  message: string;
  version?: string;
  stlBase64?: string;
}

export async function checkSolidWorksBridge(
  baseUrl = 'http://127.0.0.1:4848'
): Promise<SwBridgeStatus> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 1800);
  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        online: false,
        message: `Réponse HTTP ${res.status} de l'application locale.`,
      };
    }
    const data = (await res.json()) as {
      ok?: boolean;
      solidworksRunning?: boolean;
      version?: string;
    };
    return {
      online: Boolean(data.ok),
      solidworksRunning: Boolean(data.solidworksRunning),
      version: data.version,
      message: data.solidworksRunning
        ? `Application .exe connectée · SolidWorks actif (${data.version || 'COM'})`
        : 'Application .exe connectée · Prête à lancer SolidWorks',
    };
  } catch {
    return {
      online: false,
      message:
        'Application locale non détectée sur 127.0.0.1:4848. Installez ou réveillez Passerelle_HotRunner_SW.exe ci-dessous.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function executeSolidWorksBridgeAction(
  baseUrl: string,
  payload: SwBridgePayload
): Promise<SwBridgeActionResult> {
  const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/action`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  let data: {
    ok?: boolean;
    message?: string;
    version?: string;
    stlBase64?: string;
  } = {};
  try {
    data = (await res.json()) as typeof data;
  } catch {
    return {
      ok: false,
      agentReached: true,
      message: `Réponse invalide HTTP ${res.status} de l'application locale.`,
    };
  }
  return {
    ok: Boolean(data.ok),
    agentReached: true,
    version: data.version,
    message:
      data.message ??
      (data.ok ? 'Action exécutée dans SolidWorks.' : 'Erreur SolidWorks.'),
    stlBase64: data.stlBase64,
  };
}

export function generateSolidWorksVbaMacro(payload: SwBridgePayload): string {
  const safePath = (payload.filePath || 'C:\\HotRunner_CAO\\Buse_Serie_C.SLDPRT').replace(
    /"/g,
    ''
  );
  const safeDim = (payload.dimensionName || 'D1@Esquisse1').replace(/"/g, '');
  const dimMm = payload.dimensionValueMm ?? payload.nozzleLengthMm;

  const helperSubs = `' Sélectionne le 1er plan de référence quelle que soit la langue de SolidWorks
Function SelectFirstRefPlane(swModel As SldWorks.ModelDoc2) As Boolean
    Dim swFeat As SldWorks.Feature
    Set swFeat = swModel.FirstFeature
    Do While Not swFeat Is Nothing
        If LCase$(swFeat.GetTypeName2) = "refplane" Then
            SelectFirstRefPlane = swFeat.Select2(False, 0)
            Exit Function
        End If
        Set swFeat = swFeat.GetNextFeature
    Loop
    SelectFirstRefPlane = swModel.Extension.SelectByID2("Plan de face", "PLANE", 0, 0, 0, False, 0, Nothing, 0)
    If Not SelectFirstRefPlane Then
        SelectFirstRefPlane = swModel.Extension.SelectByID2("Front Plane", "PLANE", 0, 0, 0, False, 0, Nothing, 0)
    End If
End Function
`;

  const header = `' ============================================================================
' Macro SolidWorks VBA générée par HotRunner Modélisateur 3D
' Action : ${payload.action}
' Config : Série ${payload.nozzleLetter} | ${payload.drops} buse(s) | L=${payload.nozzleLengthMm} mm | Ø${payload.outerDiamMm}/${payload.boreDiamMm}
' ============================================================================
Option Explicit

Dim swApp As SldWorks.SldWorks
Dim swModel As SldWorks.ModelDoc2
Dim lErrors As Long
Dim lWarnings As Long

Sub main()
    Set swApp = Application.SldWorks
    swApp.Visible = True
`;

  if (payload.action === 'launch') {
    return `${header}    MsgBox "SolidWorks connecté à HotRunner Modélisateur 3D.", vbInformation, "Passerelle HotRunner"
End Sub
`;
  }

  if (payload.action === 'open_file') {
    const ext = safePath.toLowerCase().endsWith('.sldasm')
      ? 'swDocASSEMBLY'
      : safePath.toLowerCase().endsWith('.slddrw')
      ? 'swDocDRAWING'
      : 'swDocPART';
    return `${header}    Set swModel = swApp.OpenDoc6("${safePath}", ${ext}, swOpenDocOptions_Silent, "", lErrors, lWarnings)
    If swModel Is Nothing Then
        MsgBox "Impossible d'ouvrir : ${safePath} (Erreur " & lErrors & ")", vbExclamation
        Exit Sub
    End If
    swModel.ViewZoomtofit2
End Sub
`;
  }

  if (payload.action === 'update_dimension') {
    return `${header}    Set swModel = swApp.ActiveDoc
    If swModel Is Nothing Then
        Set swModel = swApp.OpenDoc6("${safePath}", swDocPART, swOpenDocOptions_Silent, "", lErrors, lWarnings)
    End If
    If swModel Is Nothing Then
        MsgBox "Aucune pièce active trouvée.", vbExclamation
        Exit Sub
    End If

    Dim swDim As SldWorks.Dimension
    Set swDim = swModel.Parameter("${safeDim}")
    If Not swDim Is Nothing Then
        swDim.SystemValue = ${dimMm} / 1000# ' ${dimMm} mm
        swModel.EditRebuild3
        swModel.ViewZoomtofit2
    Else
        MsgBox "Cote introuvable : ${safeDim}", vbExclamation
    End If
End Sub
`;
  }

  if (payload.action === 'create_assembly') {
    const pxM = (payload.pitchXMm / 1000).toFixed(4);
    const pzM = (payload.pitchZMm / 1000).toFixed(4);
    return `${header}    Dim swAssy As SldWorks.AssemblyDoc
    Dim sTemplate As String
    sTemplate = swApp.GetUserPreferenceStringValue(swDefaultTemplateAssembly)
    Set swModel = swApp.NewDocument(sTemplate, 0, 0, 0)
    If swModel Is Nothing Then
        MsgBox "Gabarit assemblage introuvable dans Options > Modèles par défaut.", vbExclamation
        Exit Sub
    End If
    Set swAssy = swModel

    Dim swComp As SldWorks.Component2
    Set swComp = swAssy.AddComponent5("${safePath}", swAddComponentConfigOptions_CurrentSelectedConfig, "", False, "", 0, 0, 0)
    If Not swComp Is Nothing Then
        Dim xOff As Double, zOff As Double
        xOff = ${pxM} / 2#
        zOff = ${pzM} / 2#
        swAssy.AddComponent5 "${safePath}", swAddComponentConfigOptions_CurrentSelectedConfig, "", False, "", xOff, 0, zOff
        ${
          payload.drops >= 2
            ? `swAssy.AddComponent5 "${safePath}", swAddComponentConfigOptions_CurrentSelectedConfig, "", False, "", -xOff, 0, -zOff`
            : ''
        }
    End If
    swModel.EditRebuild3
    swModel.ViewZoomtofit2
End Sub
`;
  }

  const rOutM = (payload.outerDiamMm / 2000).toFixed(5);
  const rBoreM = (payload.boreDiamMm / 2000).toFixed(5);
  const lenM = (payload.nozzleLengthMm / 1000).toFixed(4);
  if (payload.partType === 'manifold_plate') {
    const wM = ((payload.pitchXMm + 90) / 1000).toFixed(4);
    const dM = ((payload.pitchZMm + 80) / 1000).toFixed(4);
    return `${header}    Dim sTemplate As String
    sTemplate = swApp.GetUserPreferenceStringValue(swDefaultTemplatePart)
    Set swModel = swApp.NewDocument(sTemplate, 0, 0, 0)
    If swModel Is Nothing Then Exit Sub

    If Not SelectFirstRefPlane(swModel) Then Exit Sub
    swModel.SketchManager.InsertSketch True
    swModel.SketchManager.CreateCenterRectangle 0, 0, 0, ${wM} / 2#, ${dM} / 2#, 0
    swModel.SketchManager.InsertSketch True

    swModel.FeatureManager.FeatureExtrusion2 True, False, False, 0, 0, 0.046, 0.01, False, False, False, False, 0, 0, False, False, False, False, True, True, True, 0, 0, False
    swModel.ViewZoomtofit2
End Sub

${helperSubs}`;
  }

  return `${header}    Dim sTemplate As String
    sTemplate = swApp.GetUserPreferenceStringValue(swDefaultTemplatePart)
    Set swModel = swApp.NewDocument(sTemplate, 0, 0, 0)
    If swModel Is Nothing Then Exit Sub

    If Not SelectFirstRefPlane(swModel) Then Exit Sub
    swModel.SketchManager.InsertSketch True
    swModel.SketchManager.CreateCircleByRadius 0, 0, 0, ${rOutM}
    swModel.SketchManager.CreateCircleByRadius 0, 0, 0, ${rBoreM}
    swModel.SketchManager.InsertSketch True

    swModel.FeatureManager.FeatureExtrusion2 True, False, False, 0, 0, ${lenM}, 0.01, False, False, False, False, 0, 0, False, False, False, False, True, True, True, 0, 0, False
    swModel.ViewZoomtofit2
End Sub

${helperSubs}`;
}

/**
 * Generates the complete C# 5.0 (.NET Framework 4.x) source code for a true
 * standalone native Windows desktop + system-tray application (/target:winexe)
 * with ZERO visible CMD window, fixing COM 0x8002802B (TYPE_E_ELEMENTNOTFOUND).
 */
export function generateSolidWorksDesktopExeCSharp(port = 4848): string {
  return String.raw`// ============================================================================
// Passerelle_HotRunner_SW.cs - Application Autonome Windows + Systray SolidWorks
// Compilee automatiquement en .exe natif (/target:winexe, zero fenetre CMD)
// ============================================================================
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Globalization;
using System.IO;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

namespace HotRunnerSwBridge
{
    internal sealed class StaWorkItem
    {
        public Func<object> Work;
        public object Result;
        public Exception Error;
        public ManualResetEvent Done = new ManualResetEvent(false);
    }

    internal static class StaDispatcher
    {
        private static readonly Queue<StaWorkItem> _queue = new Queue<StaWorkItem>();
        private static readonly AutoResetEvent _signal = new AutoResetEvent(false);
        private static Thread _worker;

        public static void EnsureStarted()
        {
            if (_worker != null) return;
            _worker = new Thread(RunLoop);
            _worker.IsBackground = true;
            _worker.SetApartmentState(ApartmentState.STA);
            _worker.Start();
        }

        private static void RunLoop()
        {
            while (true)
            {
                StaWorkItem item = null;
                lock (_queue)
                {
                    if (_queue.Count > 0) item = _queue.Dequeue();
                }
                if (item == null)
                {
                    _signal.WaitOne(200);
                    continue;
                }
                try
                {
                    item.Result = item.Work();
                }
                catch (Exception ex)
                {
                    item.Error = ex;
                }
                finally
                {
                    item.Done.Set();
                }
            }
        }

        public static T Run<T>(Func<T> func)
        {
            EnsureStarted();
            StaWorkItem item = new StaWorkItem { Work = delegate { return (object)func(); } };
            lock (_queue)
            {
                _queue.Enqueue(item);
            }
            _signal.Set();
            item.Done.WaitOne();
            item.Done.Dispose();
            if (item.Error != null) throw item.Error;
            return (T)item.Result;
        }
    }

    internal static class SolidWorksController
    {
        private static readonly string[] ProgIds = new[]
        {
            "SldWorks.Application",
            "SldWorks.Application.34",
            "SldWorks.Application.33",
            "SldWorks.Application.32",
            "SldWorks.Application.31",
            "SldWorks.Application.30",
            "SldWorks.Application.29",
            "SldWorks.Application.28",
            "SldWorks.Application.27",
            "SldWorks.Application.26",
            "SldWorks.Application.25",
            "SldWorks.Application.24",
            "SldWorks.Application.23",
            "SldWorks.Application.22"
        };

        private static string _lastTemplateDir = null;

        public static object TryGetActiveSw()
        {
            for (int i = 0; i < ProgIds.Length; i++)
            {
                try
                {
                    object obj = Marshal.GetActiveObject(ProgIds[i]);
                    if (obj != null) return obj;
                }
                catch
                {
                }
            }
            return null;
        }

        public static string FindSolidWorksExePath()
        {
            string[] regPaths = new[]
            {
                @"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\SLDWORKS.exe",
                @"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\App Paths\SLDWORKS.exe"
            };
            for (int i = 0; i < regPaths.Length; i++)
            {
                try
                {
                    using (RegistryKey key = Registry.LocalMachine.OpenSubKey(regPaths[i]))
                    {
                        if (key != null)
                        {
                            object val = key.GetValue(null);
                            if (val != null)
                            {
                                string p = val.ToString().Trim('"');
                                if (File.Exists(p)) return p;
                            }
                        }
                    }
                }
                catch { }
            }

            try
            {
                using (RegistryKey clsidKey = Registry.ClassesRoot.OpenSubKey(@"SldWorks.Application\CLSID"))
                {
                    if (clsidKey != null)
                    {
                        object clsid = clsidKey.GetValue(null);
                        if (clsid != null)
                        {
                            using (RegistryKey srv = Registry.ClassesRoot.OpenSubKey(@"CLSID\" + clsid.ToString() + @"\LocalServer32"))
                            {
                                if (srv != null && srv.GetValue(null) != null)
                                {
                                    string raw = srv.GetValue(null).ToString();
                                    int idx = raw.IndexOf(".exe", StringComparison.OrdinalIgnoreCase);
                                    if (idx > 0)
                                    {
                                        string candidate = raw.Substring(0, idx + 4).Trim('"', ' ');
                                        if (File.Exists(candidate)) return candidate;
                                    }
                                }
                            }
                        }
                    }
                }
            }
            catch { }

            string pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
            string corp = Path.Combine(pf, "SOLIDWORKS Corp");
            if (Directory.Exists(corp))
            {
                string[] dirs = Directory.GetDirectories(corp, "SOLIDWORKS*");
                for (int i = 0; i < dirs.Length; i++)
                {
                    string exe = Path.Combine(dirs[i], "SLDWORKS.exe");
                    if (File.Exists(exe)) return exe;
                }
            }

            string direct = Path.Combine(corp, "SOLIDWORKS", "SLDWORKS.exe");
            if (File.Exists(direct)) return direct;
            return null;
        }

        public static string GetRevisionSafe(object swObj)
        {
            if (swObj == null) return "";
            try
            {
                dynamic sw = swObj;
                object rev = sw.RevisionNumber();
                if (rev != null) return rev.ToString();
            }
            catch { }
            try
            {
                object res = swObj.GetType().InvokeMember("RevisionNumber", BindingFlags.InvokeMethod, null, swObj, null);
                if (res != null) return res.ToString();
            }
            catch { }
            try
            {
                Process[] procs = Process.GetProcessesByName("SLDWORKS");
                if (procs.Length > 0 && procs[0].MainModule != null)
                {
                    FileVersionInfo fvi = FileVersionInfo.GetVersionInfo(procs[0].MainModule.FileName);
                    if (!string.IsNullOrEmpty(fvi.ProductVersion)) return fvi.ProductVersion;
                }
            }
            catch { }
            return "COM Actif";
        }

        private static void EnsureVisibleSafe(object swObj)
        {
            for (int attempt = 0; attempt < 10; attempt++)
            {
                try
                {
                    dynamic sw = swObj;
                    sw.Visible = true;
                    return;
                }
                catch (COMException)
                {
                    Thread.Sleep(400);
                }
                catch
                {
                    return;
                }
            }
        }

        public static object GetOrStartSolidWorks(bool startIfMissing)
        {
            object sw = TryGetActiveSw();
            if (sw != null)
            {
                EnsureVisibleSafe(sw);
                return sw;
            }
            if (!startIfMissing) return null;

            string exePath = FindSolidWorksExePath();
            if (!string.IsNullOrEmpty(exePath))
            {
                Process[] existing = Process.GetProcessesByName("SLDWORKS");
                if (existing.Length == 0)
                {
                    ProcessStartInfo psi = new ProcessStartInfo(exePath);
                    psi.UseShellExecute = true;
                    Process.Start(psi);
                }
                DateTime deadline = DateTime.UtcNow.AddSeconds(35);
                while (DateTime.UtcNow < deadline)
                {
                    Thread.Sleep(700);
                    sw = TryGetActiveSw();
                    if (sw != null)
                    {
                        EnsureVisibleSafe(sw);
                        return sw;
                    }
                }
            }

            for (int i = 0; i < ProgIds.Length; i++)
            {
                try
                {
                    Type t = Type.GetTypeFromProgID(ProgIds[i]);
                    if (t != null)
                    {
                        object created = Activator.CreateInstance(t);
                        if (created != null)
                        {
                            Thread.Sleep(1200);
                            EnsureVisibleSafe(created);
                            return created;
                        }
                    }
                }
                catch
                {
                }
            }

            throw new Exception("SolidWorks est introuvable sur ce PC (ni ouvert, ni détecté dans Program Files / Registre). Lancez SolidWorks manuellement une fois puis réessayez.");
        }

        private static string SearchFileSafe(string rootDir, string pattern, int maxDepth)
        {
            if (string.IsNullOrEmpty(rootDir) || !Directory.Exists(rootDir) || maxDepth < 0) return null;
            try
            {
                string[] files = Directory.GetFiles(rootDir, pattern);
                if (files.Length > 0) return files[0];
                if (maxDepth > 0)
                {
                    string[] subs = Directory.GetDirectories(rootDir);
                    for (int i = 0; i < subs.Length; i++)
                    {
                        string found = SearchFileSafe(subs[i], pattern, maxDepth - 1);
                        if (!string.IsNullOrEmpty(found)) return found;
                    }
                }
            }
            catch { }
            return null;
        }

        public static string ResolveTemplatePath(dynamic sw, bool isAssembly)
        {
            int prefId = isAssembly ? 10 : 8;
            string extPattern = isAssembly ? "*.asmdot" : "*.prtdot";

            try
            {
                object val = sw.GetUserPreferenceStringValue(prefId);
                if (val != null)
                {
                    string p = val.ToString();
                    if (!string.IsNullOrEmpty(p) && File.Exists(p))
                    {
                        _lastTemplateDir = Path.GetDirectoryName(p);
                        return p;
                    }
                }
            }
            catch { }

            if (!string.IsNullOrEmpty(_lastTemplateDir) && Directory.Exists(_lastTemplateDir))
            {
                string found = SearchFileSafe(_lastTemplateDir, extPattern, 1);
                if (!string.IsNullOrEmpty(found)) return found;
            }

            string exe = FindSolidWorksExePath();
            if (!string.IsNullOrEmpty(exe))
            {
                string swDir = Path.GetDirectoryName(exe);
                string[] subCandidates = new[]
                {
                    Path.Combine(swDir, @"lang\french\Tutorial"),
                    Path.Combine(swDir, @"lang\english\Tutorial"),
                    Path.Combine(swDir, @"data\templates")
                };
                for (int i = 0; i < subCandidates.Length; i++)
                {
                    string found = SearchFileSafe(subCandidates[i], extPattern, 2);
                    if (!string.IsNullOrEmpty(found)) return found;
                }
            }

            string progData = Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData);
            string swData = Path.Combine(progData, "SOLIDWORKS");
            string dataFound = SearchFileSafe(swData, extPattern, 3);
            if (!string.IsNullOrEmpty(dataFound)) return dataFound;

            throw new Exception("Gabarit SolidWorks (" + extPattern + ") introuvable. Dans SolidWorks, ouvrez Outils > Options > Modèles par défaut et vérifiez les gabarits Pièce / Assemblage.");
        }

        private static bool SelectFirstRefPlane(dynamic doc)
        {
            try
            {
                dynamic feat = doc.FirstFeature();
                while (feat != null)
                {
                    string fType = "";
                    try { fType = Convert.ToString(feat.GetTypeName2()); } catch { }
                    if (string.Equals(fType, "RefPlane", StringComparison.OrdinalIgnoreCase))
                    {
                        bool sel = false;
                        try { sel = (bool)feat.Select2(false, 0); } catch { }
                        if (sel) return true;
                    }
                    try { feat = feat.GetNextFeature(); } catch { feat = null; }
                }
            }
            catch { }

            string[] planeNames = new[] { "Plan de face", "Front Plane", "Ebene Vorne", "Alzado", "Piano frontale" };
            for (int i = 0; i < planeNames.Length; i++)
            {
                try
                {
                    bool ok = (bool)doc.Extension.SelectByID2(planeNames[i], "PLANE", 0.0, 0.0, 0.0, false, 0, null, 0);
                    if (ok) return true;
                }
                catch { }
            }
            return false;
        }

        private static List<string> CollectDimensionNames(dynamic doc)
        {
            List<string> list = new List<string>();
            try
            {
                dynamic feat = doc.FirstFeature();
                while (feat != null && list.Count < 14)
                {
                    dynamic disp = null;
                    try { disp = feat.GetFirstDisplayDimension(); } catch { }
                    while (disp != null && list.Count < 14)
                    {
                        try
                        {
                            dynamic d = disp.GetDimension2(0);
                            if (d != null)
                            {
                                string fn = Convert.ToString(d.FullName);
                                if (!string.IsNullOrEmpty(fn) && !list.Contains(fn)) list.Add(fn);
                            }
                        }
                        catch { }
                        try { disp = feat.GetNextDisplayDimension(disp); } catch { disp = null; }
                    }
                    try { feat = feat.GetNextFeature(); } catch { feat = null; }
                }
            }
            catch { }
            return list;
        }

        public static List<string> ListActiveDimensions()
        {
            return StaDispatcher.Run(delegate
            {
                object swObj = TryGetActiveSw();
                if (swObj == null) throw new Exception("SolidWorks n'est pas ouvert.");
                dynamic sw = swObj;
                dynamic doc = sw.ActiveDoc;
                if (doc == null) throw new Exception("Aucun document SolidWorks actif.");
                return CollectDimensionNames(doc);
            });
        }

        private static dynamic OpenDocumentInternal(dynamic sw, string filePath)
        {
            if (string.IsNullOrEmpty(filePath)) throw new Exception("Chemin de fichier vide.");
            if (!File.Exists(filePath)) throw new Exception("Fichier introuvable sur ce PC : " + filePath);

            string ext = Path.GetExtension(filePath).ToLowerInvariant();
            if (ext == ".step" || ext == ".stp" || ext == ".igs" || ext == ".iges")
            {
                int impErr = 0;
                dynamic impData = sw.GetImportFileData(filePath);
                dynamic impDoc = sw.LoadFile4(filePath, "r", impData, ref impErr);
                if (impDoc == null) throw new Exception("Echec import STEP/IGES : " + filePath + " (code " + impErr + ")");
                try { impDoc.ViewZoomtofit2(); } catch { }
                return impDoc;
            }

            int docType = 1;
            if (ext == ".sldasm") docType = 2;
            else if (ext == ".slddrw") docType = 3;

            int errs = 0;
            int warns = 0;
            dynamic doc = sw.OpenDoc6(filePath, docType, 1, "", ref errs, ref warns);
            if (doc == null)
            {
                throw new Exception("Impossible d'ouvrir " + filePath + " (code erreur SolidWorks " + errs + ").");
            }
            try { doc.ViewZoomtofit2(); } catch { }
            return doc;
        }

        private static dynamic CreateParametricPartInternal(
            dynamic sw,
            string partType,
            string letter,
            double lenMm,
            double outerMm,
            double boreMm,
            double pitchXMm,
            double pitchZMm,
            string optionalSavePath)
        {
            string tpl = ResolveTemplatePath(sw, false);
            dynamic doc = sw.NewDocument(tpl, 0, 0, 0);
            if (doc == null) throw new Exception("NewDocument(Pièce) a échoué avec le gabarit : " + tpl);

            if (!SelectFirstRefPlane(doc))
            {
                throw new Exception("Plan de référence introuvable dans le nouveau modèle.");
            }

            doc.SketchManager.InsertSketch(true);
            if (string.Equals(partType, "manifold_plate", StringComparison.OrdinalIgnoreCase))
            {
                double halfW = ((pitchXMm > 0 ? pitchXMm : 140.0) + 90.0) / 2000.0;
                double halfD = ((pitchZMm > 0 ? pitchZMm : 110.0) + 80.0) / 2000.0;
                doc.SketchManager.CreateCenterRectangle(0.0, 0.0, 0.0, halfW, halfD, 0.0);
                doc.SketchManager.InsertSketch(true);
                doc.FeatureManager.FeatureExtrusion2(
                    true, false, false, 0, 0, 0.046, 0.01,
                    false, false, false, false, 0.0, 0.0,
                    false, false, false, false, true, true, true, 0, 0, false);
            }
            else
            {
                double rOut = (outerMm > 0 ? outerMm : 28.0) / 2000.0;
                double rIn = (boreMm > 0 && boreMm < outerMm ? boreMm : 8.0) / 2000.0;
                double lenM = (lenMm > 0 ? lenMm : 125.0) / 1000.0;
                doc.SketchManager.CreateCircleByRadius(0.0, 0.0, 0.0, rOut);
                doc.SketchManager.CreateCircleByRadius(0.0, 0.0, 0.0, rIn);
                doc.SketchManager.InsertSketch(true);
                doc.FeatureManager.FeatureExtrusion2(
                    true, false, false, 0, 0, lenM, 0.01,
                    false, false, false, false, 0.0, 0.0,
                    false, false, false, false, true, true, true, 0, 0, false);
            }

            try { doc.ViewZoomtofit2(); } catch { }

            if (!string.IsNullOrEmpty(optionalSavePath))
            {
                string dir = Path.GetDirectoryName(optionalSavePath);
                if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);
                int sErr = 0;
                int sWarn = 0;
                try
                {
                    doc.SaveAs4(optionalSavePath, 0, 1, ref sErr, ref sWarn);
                }
                catch
                {
                    doc.SaveAs2(optionalSavePath, 0, true, false);
                }
            }
            return doc;
        }

        public static Dictionary<string, object> ExecuteAction(Dictionary<string, object> req)
        {
            return StaDispatcher.Run(delegate
            {
                string action = GetStr(req, "action", "launch");
                string filePath = GetStr(req, "filePath", "");
                string dimName = GetStr(req, "dimensionName", "D1@Esquisse1");
                double dimValMm = GetDbl(req, "dimensionValueMm", 125.0);
                string partType = GetStr(req, "partType", "nozzle_body");
                string letter = GetStr(req, "nozzleLetter", "C");
                int drops = (int)GetDbl(req, "drops", 4.0);
                double lenMm = GetDbl(req, "nozzleLengthMm", 125.0);
                double outerMm = GetDbl(req, "outerDiamMm", 28.0);
                double boreMm = GetDbl(req, "boreDiamMm", 8.0);
                double pitchX = GetDbl(req, "pitchXMm", 140.0);
                double pitchZ = GetDbl(req, "pitchZMm", 110.0);

                object swObj = GetOrStartSolidWorks(true);
                dynamic sw = swObj;
                string rev = GetRevisionSafe(swObj);
                string msg = "Action exécutée dans SolidWorks.";

                if (action == "launch")
                {
                    msg = "SolidWorks connecté et prêt (" + rev + ").";
                }
                else if (action == "open_file")
                {
                    OpenDocumentInternal(sw, filePath);
                    msg = "Fichier ouvert dans SolidWorks : " + Path.GetFileName(filePath);
                }
                else if (action == "update_dimension")
                {
                    dynamic doc = sw.ActiveDoc;
                    if (doc == null && !string.IsNullOrEmpty(filePath) && File.Exists(filePath))
                    {
                        doc = OpenDocumentInternal(sw, filePath);
                    }
                    if (doc == null)
                    {
                        throw new Exception("Aucun document SolidWorks ouvert. Ouvrez d'abord une pièce ou renseignez son chemin.");
                    }

                    dynamic dim = null;
                    try { dim = doc.Parameter(dimName); } catch { }
                    if (dim == null)
                    {
                        List<string> avail = CollectDimensionNames(doc);
                        string hint = avail.Count > 0
                            ? " Cotes disponibles : " + string.Join(", ", avail.ToArray())
                            : " Aucune cote détectée dans ce document.";
                        throw new Exception("Cote '" + dimName + "' introuvable." + hint);
                    }

                    dim.SystemValue = dimValMm / 1000.0;
                    try { doc.EditRebuild3(); } catch { }
                    try { doc.ViewZoomtofit2(); } catch { }
                    msg = string.Format(CultureInfo.InvariantCulture, "Cote {0} mise à jour à {1} mm.", dimName, dimValMm);
                }
                else if (action == "create_part")
                {
                    CreateParametricPartInternal(sw, partType, letter, lenMm, outerMm, boreMm, pitchX, pitchZ, null);
                    if (partType == "manifold_plate")
                    {
                        msg = string.Format(CultureInfo.InvariantCulture, "Plaque distributeur {0}x{1}x46 mm dessinée dans SolidWorks.", pitchX + 90.0, pitchZ + 80.0);
                    }
                    else
                    {
                        msg = string.Format(CultureInfo.InvariantCulture, "Corps de buse Série {0} (Ø{1}/Ø{2} L={3} mm) dessiné dans SolidWorks.", letter, outerMm, boreMm, lenMm);
                    }
                }
                else if (action == "create_assembly")
                {
                    string compPath = filePath;
                    if (string.IsNullOrEmpty(compPath) || !File.Exists(compPath))
                    {
                        string cacheDir = Path.Combine(
                            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                            "HotRunnerSW", "Parts");
                        compPath = Path.Combine(cacheDir, string.Format(CultureInfo.InvariantCulture, "Buse_Serie_{0}_L{1}.SLDPRT", letter, (int)lenMm));
                        if (!File.Exists(compPath))
                        {
                            CreateParametricPartInternal(sw, "nozzle_body", letter, lenMm, outerMm, boreMm, pitchX, pitchZ, compPath);
                        }
                    }
                    OpenDocumentInternal(sw, compPath);

                    string asmTpl = ResolveTemplatePath(sw, true);
                    dynamic asmDoc = sw.NewDocument(asmTpl, 0, 0, 0);
                    if (asmDoc == null) throw new Exception("Echec création nouvel assemblage.");

                    List<double[]> pts = new List<double[]>();
                    double pxM = (pitchX > 0 ? pitchX : 140.0) / 1000.0;
                    double pzM = (pitchZ > 0 ? pitchZ : 110.0) / 1000.0;
                    if (drops <= 1)
                    {
                        pts.Add(new[] { 0.0, 0.0 });
                    }
                    else if (drops == 2)
                    {
                        pts.Add(new[] { -pxM / 2.0, 0.0 });
                        pts.Add(new[] { pxM / 2.0, 0.0 });
                    }
                    else if (drops == 4)
                    {
                        pts.Add(new[] { -pxM / 2.0, -pzM / 2.0 });
                        pts.Add(new[] { pxM / 2.0, -pzM / 2.0 });
                        pts.Add(new[] { -pxM / 2.0, pzM / 2.0 });
                        pts.Add(new[] { pxM / 2.0, pzM / 2.0 });
                    }
                    else
                    {
                        double[] xs = new[] { -1.5 * pxM * 0.65, -0.5 * pxM * 0.65, 0.5 * pxM * 0.65, 1.5 * pxM * 0.65 };
                        double[] zs = new[] { -pzM / 2.0, pzM / 2.0 };
                        for (int xi = 0; xi < xs.Length; xi++)
                            for (int zi = 0; zi < zs.Length; zi++)
                                pts.Add(new[] { xs[xi], zs[zi] });
                    }

                    int inserted = 0;
                    for (int i = 0; i < pts.Count; i++)
                    {
                        try
                        {
                            object comp = asmDoc.AddComponent5(compPath, 0, "", false, "", pts[i][0], 0.0, pts[i][1]);
                            if (comp != null) inserted++;
                        }
                        catch { }
                    }

                    try { asmDoc.EditRebuild3(); } catch { }
                    try { asmDoc.ViewZoomtofit2(); } catch { }
                    msg = string.Format(CultureInfo.InvariantCulture, "Assemblage créé ({0} buse(s) insérée(s) depuis {1}).", inserted, Path.GetFileName(compPath));
                }
                else
                {
                    throw new Exception("Action inconnue : " + action);
                }

                Dictionary<string, object> res = new Dictionary<string, object>();
                res["ok"] = true;
                res["version"] = rev;
                res["message"] = msg;
                return res;
            });
        }

        private static string GetStr(Dictionary<string, object> d, string k, string def)
        {
            object v;
            if (d != null && d.TryGetValue(k, out v) && v != null) return v.ToString();
            return def;
        }

        private static double GetDbl(Dictionary<string, object> d, string k, double def)
        {
            object v;
            if (d != null && d.TryGetValue(k, out v) && v != null)
            {
                double val;
                if (double.TryParse(v.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out val)) return val;
            }
            return def;
        }
    }

    internal sealed class MainForm : Form
    {
        private readonly int _port;
        private HttpListener _listener;
        private NotifyIcon _tray;
        private bool _allowClose = false;
        private bool _trayHintShown = false;

        private Label _lblServer;
        private Label _lblSw;
        private ComboBox _cbAction;
        private ComboBox _cbSeries;
        private ComboBox _cbDrops;
        private ComboBox _cbPartType;
        private TextBox _txtFilePath;
        private TextBox _txtDimName;
        private NumericUpDown _numDimVal;
        private NumericUpDown _numLength;
        private CheckBox _chkAutostart;
        private TextBox _txtLog;
        private Button _btnExec;

        private static readonly JavaScriptSerializer Json = new JavaScriptSerializer();

        public MainForm(int port, bool startMinimized)
        {
            _port = port;
            BuildUi();
            SetupTray();
            RegisterProtocolHandler();
            StartHttpServer();
            RefreshHealthAsync();

            if (startMinimized)
            {
                WindowState = FormWindowState.Minimized;
                ShowInTaskbar = false;
            }
        }

        private Icon CreateBadgeIcon()
        {
            Bitmap bmp = new Bitmap(32, 32);
            using (Graphics g = Graphics.FromImage(bmp))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.Clear(Color.FromArgb(15, 23, 42));
                using (Brush b = new SolidBrush(Color.FromArgb(16, 185, 129)))
                {
                    g.FillEllipse(b, 2, 2, 28, 28);
                }
                using (Font f = new Font("Segoe UI", 11F, FontStyle.Bold))
                using (Brush tb = new SolidBrush(Color.White))
                {
                    g.DrawString("HR", f, tb, 4F, 6F);
                }
            }
            return Icon.FromHandle(bmp.GetHicon());
        }

        private void BuildUi()
        {
            Text = "Passerelle SolidWorks · HotRunner (Autonome)";
            ClientSize = new Size(640, 520);
            MinimumSize = new Size(580, 480);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(15, 23, 42);
            ForeColor = Color.FromArgb(241, 245, 249);
            Font = new Font("Segoe UI", 9.5F);
            Icon = CreateBadgeIcon();

            Panel topBar = new Panel { Dock = DockStyle.Top, Height = 72, BackColor = Color.FromArgb(30, 41, 59), Padding = new Padding(14, 10, 14, 10) };
            _lblServer = new Label { Left = 14, Top = 10, Width = 420, Height = 22, Font = new Font("Segoe UI", 10F, FontStyle.Bold), ForeColor = Color.FromArgb(110, 231, 183), Text = "Passerelle HTTP : démarrage..." };
            _lblSw = new Label { Left = 14, Top = 36, Width = 420, Height = 20, ForeColor = Color.FromArgb(203, 213, 225), Text = "SolidWorks : détection en cours..." };
            Button btnRefresh = new Button { Left = 445, Top = 12, Width = 88, Height = 30, Text = "Actualiser", FlatStyle = FlatStyle.Flat, BackColor = Color.FromArgb(51, 65, 85), ForeColor = Color.White };
            btnRefresh.Click += delegate { RefreshHealthAsync(); };
            Button btnHide = new Button { Left = 540, Top = 12, Width = 86, Height = 30, Text = "Systray", FlatStyle = FlatStyle.Flat, BackColor = Color.FromArgb(14, 116, 144), ForeColor = Color.White };
            btnHide.Click += delegate { MinimizeToTray(); };
            topBar.Controls.AddRange(new Control[] { _lblServer, _lblSw, btnRefresh, btnHide });

            Panel body = new Panel { Left = 14, Top = 82, Width = 612, Height = 250, BackColor = Color.FromArgb(22, 32, 50), Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right };

            Label lAct = new Label { Left = 12, Top = 14, Width = 140, Text = "Action SolidWorks :" };
            _cbAction = new ComboBox { Left = 156, Top = 11, Width = 240, DropDownStyle = ComboBoxStyle.DropDownList, BackColor = Color.FromArgb(30, 41, 59), ForeColor = Color.White };
            _cbAction.Items.AddRange(new object[] { "Lancer / Connecter SolidWorks", "Ouvrir fichier CAO", "Modifier cote pilotante", "Créer Assemblage HotRunner", "Dessiner Pièce Paramétrique" });
            _cbAction.SelectedIndex = 0;

            Button btnLaunchNow = new Button { Left = 412, Top = 10, Width = 186, Height = 28, Text = "Lancer SolidWorks", FlatStyle = FlatStyle.Flat, BackColor = Color.FromArgb(5, 150, 105), ForeColor = Color.White, Font = new Font("Segoe UI", 9F, FontStyle.Bold) };
            btnLaunchNow.Click += delegate { RunUiAction("launch"); };

            Label lFile = new Label { Left = 12, Top = 50, Width = 140, Text = "Fichier (.SLDPRT/.ASM) :" };
            _txtFilePath = new TextBox { Left = 156, Top = 47, Width = 342, BackColor = Color.FromArgb(30, 41, 59), ForeColor = Color.White, Text = @"C:\HotRunner_CAO\Buse_Serie_C.SLDPRT" };
            Button btnBrowse = new Button { Left = 506, Top = 46, Width = 92, Height = 25, Text = "Parcourir...", FlatStyle = FlatStyle.Flat, BackColor = Color.FromArgb(51, 65, 85), ForeColor = Color.White };
            btnBrowse.Click += delegate { BrowseCadFile(); };

            Label lDim = new Label { Left = 12, Top = 86, Width = 140, Text = "Cote SW & valeur (mm) :" };
            _txtDimName = new TextBox { Left = 156, Top = 83, Width = 165, BackColor = Color.FromArgb(30, 41, 59), ForeColor = Color.White, Text = "D1@Esquisse1" };
            _numDimVal = new NumericUpDown { Left = 328, Top = 83, Width = 78, Minimum = 1, Maximum = 2000, DecimalPlaces = 1, Value = 125, BackColor = Color.FromArgb(30, 41, 59), ForeColor = Color.White };
            Button btnScanDims = new Button { Left = 412, Top = 82, Width = 186, Height = 25, Text = "Lister cotes du doc actif", FlatStyle = FlatStyle.Flat, BackColor = Color.FromArgb(51, 65, 85), ForeColor = Color.White };
            btnScanDims.Click += delegate { ScanActiveDims(); };

            Label lParam = new Label { Left = 12, Top = 122, Width = 140, Text = "Paramètres pièce/ass. :" };
            _cbPartType = new ComboBox { Left = 156, Top = 119, Width = 145, DropDownStyle = ComboBoxStyle.DropDownList, BackColor = Color.FromArgb(30, 41, 59), ForeColor = Color.White };
            _cbPartType.Items.AddRange(new object[] { "Corps de buse", "Plaque distributeur" });
            _cbPartType.SelectedIndex = 0;

            _cbSeries = new ComboBox { Left = 308, Top = 119, Width = 70, DropDownStyle = ComboBoxStyle.DropDownList, BackColor = Color.FromArgb(30, 41, 59), ForeColor = Color.White };
            _cbSeries.Items.AddRange(new object[] { "Série A", "Série B", "Série C", "Série D" });
            _cbSeries.SelectedIndex = 2;

            _cbDrops = new ComboBox { Left = 385, Top = 119, Width = 80, DropDownStyle = ComboBoxStyle.DropDownList, BackColor = Color.FromArgb(30, 41, 59), ForeColor = Color.White };
            _cbDrops.Items.AddRange(new object[] { "1 buse", "2 buses", "4 buses", "8 buses" });
            _cbDrops.SelectedIndex = 2;

            _numLength = new NumericUpDown { Left = 472, Top = 119, Width = 75, Minimum = 40, Maximum = 500, Value = 125, BackColor = Color.FromArgb(30, 41, 59), ForeColor = Color.White };
            Label lMm = new Label { Left = 552, Top = 122, Width = 40, Text = "mm" };

            _btnExec = new Button { Left = 156, Top = 162, Width = 250, Height = 34, Text = "Exécuter l'action sélectionnée", FlatStyle = FlatStyle.Flat, BackColor = Color.FromArgb(2, 132, 199), ForeColor = Color.White, Font = new Font("Segoe UI", 9.5F, FontStyle.Bold) };
            _btnExec.Click += delegate { RunSelectedAction(); };

            _chkAutostart = new CheckBox { Left = 156, Top = 208, Width = 360, Text = "Démarrer automatiquement dans la barre des tâches avec Windows", Checked = IsAutostartEnabled() };
            _chkAutostart.CheckedChanged += delegate { SetAutostart(_chkAutostart.Checked); };

            body.Controls.AddRange(new Control[]
            {
                lAct, _cbAction, btnLaunchNow,
                lFile, _txtFilePath, btnBrowse,
                lDim, _txtDimName, _numDimVal, btnScanDims,
                lParam, _cbPartType, _cbSeries, _cbDrops, _numLength, lMm,
                _btnExec, _chkAutostart
            });

            Label lLog = new Label { Left = 14, Top = 340, Width = 300, Text = "Journal d'exécution COM & HTTP :", ForeColor = Color.FromArgb(148, 163, 184) };
            _txtLog = new TextBox
            {
                Left = 14,
                Top = 362,
                Width = 612,
                Height = 144,
                Multiline = true,
                ReadOnly = true,
                ScrollBars = ScrollBars.Vertical,
                BackColor = Color.FromArgb(11, 18, 32),
                ForeColor = Color.FromArgb(186, 230, 253),
                Font = new Font("Consolas", 8.5F),
                Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right
            };

            Controls.AddRange(new Control[] { topBar, body, lLog, _txtLog });

            FormClosing += delegate(object s, FormClosingEventArgs e)
            {
                if (!_allowClose && e.CloseReason == CloseReason.UserClosing)
                {
                    e.Cancel = true;
                    MinimizeToTray();
                }
            };
        }

        private void SetupTray()
        {
            ContextMenuStrip menu = new ContextMenuStrip();
            menu.Items.Add("Ouvrir la Passerelle SolidWorks", null, delegate { RestoreFromTray(); });
            menu.Items.Add("Lancer / Connecter SolidWorks", null, delegate { RunUiAction("launch"); });
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("Quitter", null, delegate
            {
                _allowClose = true;
                if (_tray != null) _tray.Visible = false;
                try { if (_listener != null) _listener.Stop(); } catch { }
                Application.Exit();
            });

            _tray = new NotifyIcon
            {
                Icon = Icon,
                Text = "Passerelle SolidWorks HotRunner (port " + _port + ")",
                ContextMenuStrip = menu,
                Visible = true
            };
            _tray.DoubleClick += delegate { RestoreFromTray(); };
        }

        private void MinimizeToTray()
        {
            Hide();
            ShowInTaskbar = false;
            if (!_trayHintShown && _tray != null)
            {
                _trayHintShown = true;
                _tray.ShowBalloonTip(2500, "Passerelle SolidWorks HotRunner", "Active en arrière-plan sur http://127.0.0.1:" + _port, ToolTipIcon.Info);
            }
        }

        public void RestoreFromTray()
        {
            ShowInTaskbar = true;
            Show();
            WindowState = FormWindowState.Normal;
            Activate();
        }

        private void Log(string msg)
        {
            if (IsDisposed) return;
            Action append = delegate
            {
                string line = "[" + DateTime.Now.ToString("HH:mm:ss") + "] " + msg + Environment.NewLine;
                _txtLog.AppendText(line);
            };
            if (InvokeRequired) BeginInvoke(append);
            else append();
        }

        private void BrowseCadFile()
        {
            using (OpenFileDialog ofd = new OpenFileDialog())
            {
                ofd.Filter = "Fichiers SolidWorks / CAO (*.sldprt;*.sldasm;*.slddrw;*.step;*.stp)|*.sldprt;*.sldasm;*.slddrw;*.step;*.stp|Tous (*.*)|*.*";
                if (ofd.ShowDialog(this) == DialogResult.OK)
                {
                    _txtFilePath.Text = ofd.FileName;
                }
            }
        }

        private void ScanActiveDims()
        {
            ThreadPool.QueueUserWorkItem(delegate
            {
                try
                {
                    List<string> dims = SolidWorksController.ListActiveDimensions();
                    if (dims.Count == 0)
                    {
                        Log("Aucune cote détectée dans le document actif.");
                    }
                    else
                    {
                        Log("Cotes détectées : " + string.Join(", ", dims.ToArray()));
                        BeginInvoke((Action)delegate { _txtDimName.Text = dims[0]; });
                    }
                }
                catch (Exception ex)
                {
                    Log("Scan cotes : " + ex.Message);
                }
            });
        }

        private void RunSelectedAction()
        {
            int idx = _cbAction.SelectedIndex;
            string action = "launch";
            if (idx == 1) action = "open_file";
            else if (idx == 2) action = "update_dimension";
            else if (idx == 3) action = "create_assembly";
            else if (idx == 4) action = "create_part";
            RunUiAction(action);
        }

        private void RunUiAction(string action)
        {
            string[] letters = new[] { "A", "B", "C", "D" };
            int[] dropsList = new[] { 1, 2, 4, 8 };
            double[] outDiams = new[] { 18.0, 22.0, 28.0, 36.0 };
            double[] boreDiams = new[] { 4.0, 6.0, 8.0, 12.0 };
            int si = Math.Max(0, _cbSeries.SelectedIndex);
            int di = Math.Max(0, _cbDrops.SelectedIndex);

            Dictionary<string, object> req = new Dictionary<string, object>();
            req["action"] = action;
            req["filePath"] = _txtFilePath.Text.Trim();
            req["dimensionName"] = _txtDimName.Text.Trim();
            req["dimensionValueMm"] = (double)_numDimVal.Value;
            req["partType"] = _cbPartType.SelectedIndex == 1 ? "manifold_plate" : "nozzle_body";
            req["nozzleLetter"] = letters[si];
            req["drops"] = dropsList[di];
            req["nozzleLengthMm"] = (double)_numLength.Value;
            req["outerDiamMm"] = outDiams[si];
            req["boreDiamMm"] = boreDiams[si];
            req["pitchXMm"] = 140.0;
            req["pitchZMm"] = 110.0;

            _btnExec.Enabled = false;
            Log("Exécution : " + action + "...");
            ThreadPool.QueueUserWorkItem(delegate
            {
                try
                {
                    Dictionary<string, object> res = SolidWorksController.ExecuteAction(req);
                    Log("OK : " + res["message"]);
                    RefreshHealthAsync();
                }
                catch (Exception ex)
                {
                    Log("ERREUR : " + ex.Message);
                }
                finally
                {
                    BeginInvoke((Action)delegate { if (!IsDisposed) _btnExec.Enabled = true; });
                }
            });
        }

        private void RefreshHealthAsync()
        {
            ThreadPool.QueueUserWorkItem(delegate
            {
                bool running = false;
                string ver = "";
                try
                {
                    StaDispatcher.Run(delegate
                    {
                        object sw = SolidWorksController.TryGetActiveSw();
                        if (sw != null)
                        {
                            running = true;
                            ver = SolidWorksController.GetRevisionSafe(sw);
                        }
                        return true;
                    });
                }
                catch { }
                BeginInvoke((Action)delegate
                {
                    if (IsDisposed) return;
                    if (running)
                    {
                        _lblSw.ForeColor = Color.FromArgb(110, 231, 183);
                        _lblSw.Text = "SolidWorks : actif (" + ver + ")";
                    }
                    else
                    {
                        _lblSw.ForeColor = Color.FromArgb(252, 211, 77);
                        _lblSw.Text = "SolidWorks : prêt à être lancé";
                    }
                });
            });
        }

        private void StartHttpServer()
        {
            try
            {
                try
                {
                    _listener = new HttpListener();
                    _listener.Prefixes.Add("http://127.0.0.1:" + _port + "/");
                    _listener.Prefixes.Add("http://localhost:" + _port + "/");
                    _listener.Start();
                }
                catch
                {
                    _listener = new HttpListener();
                    _listener.Prefixes.Add("http://127.0.0.1:" + _port + "/");
                    _listener.Start();
                }
                _lblServer.Text = "Passerelle HTTP active : http://127.0.0.1:" + _port;
                Log("Serveur local démarré sur http://127.0.0.1:" + _port);

                Thread t = new Thread(HttpAcceptLoop);
                t.IsBackground = true;
                t.Start();
            }
            catch (Exception ex)
            {
                _lblServer.ForeColor = Color.FromArgb(252, 165, 165);
                _lblServer.Text = "Erreur port " + _port + " : " + ex.Message;
                Log("Erreur serveur HTTP : " + ex.Message);
            }
        }

        private void HttpAcceptLoop()
        {
            while (_listener != null && _listener.IsListening)
            {
                try
                {
                    HttpListenerContext ctx = _listener.GetContext();
                    ThreadPool.QueueUserWorkItem(delegate { HandleHttpContext(ctx); });
                }
                catch
                {
                    break;
                }
            }
        }

        private void HandleHttpContext(HttpListenerContext ctx)
        {
            try
            {
                HttpListenerRequest req = ctx.Request;
                if (req.HttpMethod == "OPTIONS")
                {
                    Dictionary<string, object> okOpt = new Dictionary<string, object>();
                    okOpt["ok"] = true;
                    WriteJson(ctx, okOpt, 200);
                    return;
                }

                string path = req.Url != null ? req.Url.AbsolutePath : "/";
                if (path == "/health")
                {
                    bool running = false;
                    string ver = "";
                    StaDispatcher.Run(delegate
                    {
                        object sw = SolidWorksController.TryGetActiveSw();
                        if (sw != null)
                        {
                            running = true;
                            ver = SolidWorksController.GetRevisionSafe(sw);
                        }
                        return true;
                    });
                    Dictionary<string, object> health = new Dictionary<string, object>();
                    health["ok"] = true;
                    health["solidworksRunning"] = running;
                    health["version"] = ver;
                    WriteJson(ctx, health, 200);
                    return;
                }

                if (path == "/focus")
                {
                    BeginInvoke((Action)delegate { RestoreFromTray(); });
                    Dictionary<string, object> fRes = new Dictionary<string, object>();
                    fRes["ok"] = true;
                    WriteJson(ctx, fRes, 200);
                    return;
                }

                if (path == "/action" && req.HttpMethod == "POST")
                {
                    string bodyText;
                    using (StreamReader sr = new StreamReader(req.InputStream, req.ContentEncoding ?? Encoding.UTF8))
                    {
                        bodyText = sr.ReadToEnd();
                    }
                    Dictionary<string, object> payload = Json.Deserialize<Dictionary<string, object>>(bodyText);
                    Log("Web -> " + (payload != null && payload.ContainsKey("action") ? payload["action"] : "action"));
                    Dictionary<string, object> res = SolidWorksController.ExecuteAction(payload);
                    Log("Web OK : " + res["message"]);
                    RefreshHealthAsync();
                    WriteJson(ctx, res, 200);
                    return;
                }

                Dictionary<string, object> notFound = new Dictionary<string, object>();
                notFound["ok"] = false;
                notFound["message"] = "Endpoint inconnu.";
                WriteJson(ctx, notFound, 404);
            }
            catch (Exception ex)
            {
                Log("Web ERREUR : " + ex.Message);
                Dictionary<string, object> errObj = new Dictionary<string, object>();
                errObj["ok"] = false;
                errObj["message"] = ex.Message;
                try { WriteJson(ctx, errObj, 500); } catch { }
            }
        }

        private static void WriteJson(HttpListenerContext ctx, object obj, int statusCode)
        {
            ctx.Response.StatusCode = statusCode;
            ctx.Response.Headers["Access-Control-Allow-Origin"] = "*";
            ctx.Response.Headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
            ctx.Response.Headers["Access-Control-Allow-Headers"] = "Content-Type, Access-Control-Request-Private-Network";
            ctx.Response.Headers["Access-Control-Allow-Private-Network"] = "true";
            ctx.Response.ContentType = "application/json; charset=utf-8";
            string json = Json.Serialize(obj);
            byte[] buf = Encoding.UTF8.GetBytes(json);
            ctx.Response.ContentLength64 = buf.Length;
            ctx.Response.OutputStream.Write(buf, 0, buf.Length);
            ctx.Response.Close();
        }

        private static void RegisterProtocolHandler()
        {
            try
            {
                string exePath = Application.ExecutablePath;
                using (RegistryKey root = Registry.CurrentUser.CreateSubKey(@"Software\Classes\hotrunner-sw"))
                {
                    if (root != null)
                    {
                        root.SetValue("", "URL:Passerelle SolidWorks HotRunner");
                        root.SetValue("URL Protocol", "");
                        using (RegistryKey cmd = root.CreateSubKey(@"shell\open\command"))
                        {
                            if (cmd != null) cmd.SetValue("", "\"" + exePath + "\" --tray");
                        }
                    }
                }
            }
            catch { }
        }

        private static bool IsAutostartEnabled()
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run", false))
                {
                    return key != null && key.GetValue("HotRunnerSwBridge") != null;
                }
            }
            catch { return false; }
        }

        private static void SetAutostart(bool enable)
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run", true))
                {
                    if (key == null) return;
                    if (enable) key.SetValue("HotRunnerSwBridge", "\"" + Application.ExecutablePath + "\" --tray");
                    else key.DeleteValue("HotRunnerSwBridge", false);
                }
            }
            catch { }
        }
    }

    internal static class Program
    {
        [STAThread]
        private static void Main(string[] args)
        {
            bool createdNew;
            using (Mutex mutex = new Mutex(true, "HotRunner_Passerelle_SW_SingleInstance", out createdNew))
            {
                if (!createdNew)
                {
                    try
                    {
                        using (WebClient wc = new WebClient())
                        {
                            wc.DownloadString("http://127.0.0.1:${port}/focus");
                        }
                    }
                    catch { }
                    return;
                }

                bool startTray = false;
                if (args != null)
                {
                    for (int i = 0; i < args.Length; i++)
                    {
                        if (args[i] != null && args[i].IndexOf("tray", StringComparison.OrdinalIgnoreCase) >= 0)
                        {
                            startTray = true;
                        }
                    }
                }

                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new MainForm(${port}, startTray));
            }
        }
    }
}
`;
}

/**
 * Generates a single-file 1-click Windows installer (.cmd) that compiles the native
 * Passerelle_HotRunner_SW.exe (/target:winexe, zero CMD window) using Windows's
 * built-in .NET Framework 4 csc.exe, creates a Desktop shortcut, registers the
 * hotrunner-sw:// protocol, launches the .exe silently, and exits immediately.
 */
export function generateSolidWorksExeInstallerCmd(port = 4848): string {
  const csSource = generateSolidWorksDesktopExeCSharp(port);
  const psScript = [
    '$ErrorActionPreference = "Stop"',
    '$appDir = Join-Path $env:LOCALAPPDATA "HotRunnerSW"',
    'New-Item -ItemType Directory -Force -Path $appDir | Out-Null',
    '$raw = [IO.File]::ReadAllText($env:SELF_FILE, [Text.Encoding]::UTF8)',
    '$marker = "/* ===HOTRUNNER_CSHARP_START=== */"',
    '$idx = $raw.IndexOf($marker)',
    'if ($idx -lt 0) { throw "Source C# introuvable dans le fichier installateur." }',
    '$csCode = $raw.Substring($idx + $marker.Length).TrimStart("`r", "`n")',
    '$csPath = Join-Path $appDir "Passerelle_HotRunner_SW.cs"',
    '$exePath = Join-Path $appDir "Passerelle_HotRunner_SW.exe"',
    '[IO.File]::WriteAllText($csPath, $csCode, (New-Object System.Text.UTF8Encoding($true)))',
    '$csc64 = "$env:WINDIR\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe"',
    '$csc32 = "$env:WINDIR\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe"',
    '$csc = if (Test-Path $csc64) { $csc64 } elseif (Test-Path $csc32) { $csc32 } else { "" }',
    'if (-not $csc) { throw "Compilateur .NET Framework 4 (csc.exe) introuvable sur ce Windows." }',
    'Get-Process -Name "Passerelle_HotRunner_SW" -ErrorAction SilentlyContinue | Stop-Process -Force',
    '$outArg = "/out:$exePath"',
    '$compileOut = & $csc /nologo /target:winexe /optimize+ /utf8output $outArg /r:System.dll /r:System.Core.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll /r:System.Web.Extensions.dll /r:Microsoft.CSharp.dll "$csPath" 2>&1',
    'if ($LASTEXITCODE -ne 0) { throw ("Echec compilation .exe : " + ($compileOut -join "`n")) }',
    '$desktop = [Environment]::GetFolderPath("Desktop")',
    '$wsh = New-Object -ComObject WScript.Shell',
    '$lnk = $wsh.CreateShortcut((Join-Path $desktop "Passerelle SolidWorks HotRunner.lnk"))',
    '$lnk.TargetPath = $exePath',
    '$lnk.WorkingDirectory = $appDir',
    '$lnk.Description = "Application autonome Passerelle SolidWorks HotRunner"',
    '$lnk.Save()',
    'Start-Process -FilePath $exePath',
  ].join('\r\n');

  const psBase64 = (() => {
    const bytes = new TextEncoder().encode(psScript);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin);
  })();

  const cmdHeader = [
    '@echo off',
    'setlocal',
    'title Installation Passerelle SolidWorks HotRunner (.exe)',
    'echo Generation de l application autonome Passerelle_HotRunner_SW.exe...',
    'set "SELF_FILE=%~f0"',
    `powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${psBase64}')); Invoke-Expression $s"`,
    'if errorlevel 1 (',
    '  echo.',
    '  echo Echec de creation de l application .exe.',
    '  pause',
    '  exit /b 1',
    ')',
    'exit /b 0',
    '',
    '/* ===HOTRUNNER_CSHARP_START=== */',
  ].join('\r\n');

  return `${cmdHeader}\r\n${csSource.replace(/\r?\n/g, '\r\n')}`;
}

/**
 * Generates a silent VBScript launcher (0 = completely hidden, no black CMD window)
 * for users who want to wake Passerelle_HotRunner_SW.exe or run scripts invisibly.
 */
export function generateSilentVbsLauncher(): string {
  return [
    `' Lanceur 100% silencieux (aucune fenetre CMD visible)`,
    `Set shell = CreateObject("WScript.Shell")`,
    `Set fso = CreateObject("Scripting.FileSystemObject")`,
    `localExe = shell.ExpandEnvironmentStrings("%LOCALAPPDATA%\\HotRunnerSW\\Passerelle_HotRunner_SW.exe")`,
    `scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)`,
    `localPs1 = fso.BuildPath(scriptDir, "HotRunner_SW_Bridge.ps1")`,
    `If fso.FileExists(localExe) Then`,
    `    shell.Run """" & localExe & """ --tray", 0, False`,
    `ElseIf fso.FileExists(localPs1) Then`,
    `    shell.Run "powershell -WindowStyle Hidden -NoProfile -ExecutionPolicy Bypass -File """ & localPs1 & """", 0, False`,
    `Else`,
    `    MsgBox "Placez ce script avec HotRunner_SW_Bridge.ps1 ou installez d'abord Passerelle_HotRunner_SW.exe.", vbInformation, "Passerelle HotRunner"`,
    `End If`,
  ].join('\r\n');
}

export function generateSolidWorksPowerShellBridge(port = 4848): string {
  return `# ============================================================================
# HotRunner - Agent Passerelle Locale SolidWorks (COM Windows -> Web App)
# Port local : http://127.0.0.1:${port}/
# ============================================================================
$ErrorActionPreference = "Stop"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:${port}/")
$listener.Start()

function Get-SwApp($startIfMissing = $true) {
    $progIds = @("SldWorks.Application", "SldWorks.Application.34", "SldWorks.Application.33", "SldWorks.Application.32", "SldWorks.Application.31", "SldWorks.Application.30", "SldWorks.Application.29", "SldWorks.Application.28")
    foreach ($pid in $progIds) {
        try {
            $obj = [Runtime.InteropServices.Marshal]::GetActiveObject($pid)
            if ($obj) {
                try { $obj.Visible = $true } catch {}
                return $obj
            }
        } catch {}
    }
    if (-not $startIfMissing) { return $null }

    $exe = $null
    try {
        $reg = Get-ItemProperty "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\SLDWORKS.exe" -ErrorAction SilentlyContinue
        if ($reg -and (Test-Path $reg.'(default)')) { $exe = $reg.'(default)' }
    } catch {}
    if ($exe) {
        Start-Process -FilePath $exe
        for ($i = 0; $i -lt 40; $i++) {
            Start-Sleep -Milliseconds 700
            foreach ($pid in $progIds) {
                try {
                    $obj = [Runtime.InteropServices.Marshal]::GetActiveObject($pid)
                    if ($obj) {
                        try { $obj.Visible = $true } catch {}
                        return $obj
                    }
                } catch {}
            }
        }
    }
    $type = [Type]::GetTypeFromProgID("SldWorks.Application")
    if (-not $type) { throw "SolidWorks introuvable sur ce PC Windows." }
    $app = [Activator]::CreateInstance($type)
    Start-Sleep -Milliseconds 1200
    try { $app.Visible = $true } catch {}
    return $app
}

function Write-JsonResponse($ctx, $obj, $status = 200) {
    $ctx.Response.StatusCode = $status
    $ctx.Response.Headers.Add("Access-Control-Allow-Origin", "*")
    $ctx.Response.Headers.Add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
    $ctx.Response.Headers.Add("Access-Control-Allow-Headers", "Content-Type, Access-Control-Request-Private-Network")
    $ctx.Response.Headers.Add("Access-Control-Allow-Private-Network", "true")
    $ctx.Response.ContentType = "application/json; charset=utf-8"
    $json = ($obj | ConvertTo-Json -Depth 6 -Compress)
    $bytes = [Text.Encoding]::UTF8.GetBytes($json)
    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $ctx.Response.Close()
}

while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    if ($req.HttpMethod -eq "OPTIONS") {
        Write-JsonResponse $ctx @{ ok = $true }
        continue
    }

    if ($req.Url.AbsolutePath -eq "/health") {
        $running = $false
        $ver = ""
        try {
            $sw = Get-SwApp $false
            if ($sw) {
                $running = $true
                try { $ver = $sw.RevisionNumber() } catch { $ver = "COM Actif" }
            }
        } catch {}
        Write-JsonResponse $ctx @{ ok = $true; solidworksRunning = $running; version = $ver }
        continue
    }

    if ($req.Url.AbsolutePath -eq "/action" -and $req.HttpMethod -eq "POST") {
        try {
            $reader = New-Object IO.StreamReader($req.InputStream, $req.ContentEncoding)
            $body = $reader.ReadToEnd() | ConvertFrom-Json
            $sw = Get-SwApp $true
            $msg = "Action exécutée dans SolidWorks."

            switch ($body.action) {
                "launch" {
                    $rev = "Connecté"
                    try { $rev = $sw.RevisionNumber() } catch {}
                    $msg = "SolidWorks lancé et prêt (" + $rev + ")."
                }
                "open_file" {
                    $p = [string]$body.filePath
                    if (-not (Test-Path $p)) { throw "Fichier introuvable : $p" }
                    $docType = 1
                    if ($p -match "\\.sldasm$") { $docType = 2 }
                    elseif ($p -match "\\.slddrw$") { $docType = 3 }
                    $errs = 0; $warns = 0
                    $doc = $sw.OpenDoc6($p, $docType, 1, "", [ref]$errs, [ref]$warns)
                    if (-not $doc) { throw "Ouverture impossible : $p (code $errs)" }
                    try { $doc.ViewZoomtofit2() } catch {}
                    $msg = "Fichier ouvert : $p"
                }
                "update_dimension" {
                    $doc = $sw.ActiveDoc
                    if (-not $doc -and $body.filePath -and (Test-Path $body.filePath)) {
                        $errs = 0; $warns = 0
                        $doc = $sw.OpenDoc6([string]$body.filePath, 1, 1, "", [ref]$errs, [ref]$warns)
                    }
                    if (-not $doc) { throw "Aucun document SolidWorks actif." }
                    $dim = $doc.Parameter([string]$body.dimensionName)
                    if (-not $dim) { throw "Cote introuvable : $($body.dimensionName)" }
                    $dim.SystemValue = ([double]$body.dimensionValueMm) / 1000.0
                    $doc.EditRebuild3() | Out-Null
                    try { $doc.ViewZoomtofit2() } catch {}
                    $msg = "Cote $($body.dimensionName) mise à jour à $($body.dimensionValueMm) mm."
                }
                "create_assembly" {
                    $tpl = $sw.GetUserPreferenceStringValue(10)
                    $doc = $sw.NewDocument($tpl, 0, 0, 0)
                    $msg = "Nouvel assemblage créé dans SolidWorks."
                }
                "create_part" {
                    $tpl = $sw.GetUserPreferenceStringValue(8)
                    $doc = $sw.NewDocument($tpl, 0, 0, 0)
                    $feat = $doc.FirstFeature()
                    $selected = $false
                    while ($feat) {
                        if ($feat.GetTypeName2() -eq "RefPlane") {
                            $selected = $feat.Select2($false, 0)
                            break
                        }
                        $feat = $feat.GetNextFeature()
                    }
                    if (-not $selected) {
                        $doc.Extension.SelectByID2("Plan de face", "PLANE", 0, 0, 0, $false, 0, $null, 0) | Out-Null
                    }
                    $doc.SketchManager.InsertSketch($true)
                    $rOut = ([double]$body.outerDiamMm) / 2000.0
                    $rIn = ([double]$body.boreDiamMm) / 2000.0
                    $len = ([double]$body.nozzleLengthMm) / 1000.0
                    $doc.SketchManager.CreateCircleByRadius(0, 0, 0, $rOut) | Out-Null
                    $doc.SketchManager.CreateCircleByRadius(0, 0, 0, $rIn) | Out-Null
                    $doc.SketchManager.InsertSketch($true)
                    $doc.FeatureManager.FeatureExtrusion2($true, $false, $false, 0, 0, $len, 0.01, $false, $false, $false, $false, 0, 0, $false, $false, $false, $false, $true, $true, $true, 0, 0, $false) | Out-Null
                    try { $doc.ViewZoomtofit2() } catch {}
                    $msg = "Pièce dessinée dans SolidWorks."
                }
            }

            Write-JsonResponse $ctx @{ ok = $true; message = $msg }
        } catch {
            Write-JsonResponse $ctx @{ ok = $false; message = $_.Exception.Message } 500
        }
        continue
    }

    Write-JsonResponse $ctx @{ ok = $false; message = "Endpoint inconnu." } 404
}
`;
}

export function generateWindowsLauncherBat(): string {
  return [
    '@echo off',
    'title Passerelle SolidWorks - HotRunner',
    'wscript //nologo "%~dp0Lancer_Passerelle_Silencieuse.vbs" 2>nul && exit /b 0',
    'start "" /min powershell -WindowStyle Hidden -NoProfile -ExecutionPolicy Bypass -File "%~dp0HotRunner_SW_Bridge.ps1"',
    'exit /b 0',
  ].join('\r\n');
}
