import type { RepoInfo, Category, Check, CheckStatus } from '../types';

// ── Helpers ──────────────────────────────────────────────────────────────────

function hasFile(files: string[], ...patterns: (string | RegExp)[]): boolean {
  return files.some(f =>
    patterns.some(p => (typeof p === 'string' ? f.toLowerCase().includes(p) : p.test(f.toLowerCase())))
  );
}

function hasFileByExtension(files: string[], ...exts: string[]): boolean {
  return files.some(f => exts.some(e => f.toLowerCase().endsWith(e)));
}

function readmeLower(content: string): string {
  return content.toLowerCase();
}

function readmeContains(content: string, ...terms: string[]): boolean {
  const lower = readmeLower(content);
  return terms.some(t => lower.includes(t));
}

function check(
  id: string,
  name: string,
  description: string,
  priority: Check['priority'],
  maxPoints: number,
  status: CheckStatus,
  earnedPoints: number,
  detail?: string,
  recommendation?: string,
  learnMoreUrl?: string
): Check {
  return { id, name, description, priority, maxPoints, earnedPoints, status, detail, recommendation, learnMoreUrl };
}

// ── OSH-appropriate licenses ──────────────────────────────────────────────────

const OSH_LICENSES = [
  'cern-ohl', 'cern ohl', 'tapr', 'solderpad', 'cc-by-sa', 'cc by sa',
  'open hardware', 'oshw'
];

const SOFTWARE_LICENSES = [
  'mit', 'apache', 'gpl', 'lgpl', 'bsd', 'mpl', 'isc', 'unlicense', 'wtfpl'
];

function detectLicense(licenseId: string | null, readmeContent: string): { isOsh: boolean; isSoftware: boolean; hasAny: boolean } {
  const text = ((licenseId ?? '') + ' ' + readmeContent.slice(0, 2000)).toLowerCase();
  const isOsh = OSH_LICENSES.some(l => text.includes(l));
  const isSoftware = !isOsh && SOFTWARE_LICENSES.some(l => text.includes(l));
  const hasAny = isOsh || isSoftware || !!licenseId;
  return { isOsh, isSoftware, hasAny };
}

// ── CAD file patterns ─────────────────────────────────────────────────────────

const NATIVE_CAD_EXTENSIONS = [
  '.kicad_sch', '.kicad_pcb', '.kicad_pro', '.kicad_mod',
  '.fcstd',
  '.f3d', '.f3z',
  '.sch', '.brd',    // Eagle (legacy)
  '.schdoc', '.pcbdoc',  // Altium
  '.scad',           // OpenSCAD
  '.blend',          // Blender
  '.asc',            // LTspice
  '.lbr',            // Eagle library
  '.stp', '.step',   // STEP (neutral but also native for some)
];

const EXPORT_EXTENSIONS = [
  '.gbr', '.gtl', '.gbl', '.gts', '.gbs', '.gko', '.gm1',
  '.drl', '.xln', '.exc', '.excellon',
  '.stl',
  '.dxf',
  '.svg',
  '.eps',
];

const FIRMWARE_EXTENSIONS = ['.ino', '.c', '.cpp', '.h', '.hpp', '.py', '.rs', '.hex', '.bin'];

const FIRMWARE_FOLDERS = ['firmware', 'software', 'src', 'code', 'arduino', 'esp', 'microcontroller'];

// ── Category builders ────────────────────────────────────────────────────────

function buildLicensing(repo: RepoInfo): Category {
  const files = repo.files;
  const readme = repo.readmeContent;
  const lic = detectLicense(repo.license, readme);

  const licenseFilePresent = hasFile(files, 'license', 'licence', 'copying');
  const licenseHeadersPresent = hasFile(files, 'spdx', 'spdx-filecopyright') ||
    readme.includes('SPDX-License-Identifier');
  const scopeDeclared = readmeContains(readme, 'hardware is licensed', 'licensed under', 'released under',
    'open source hardware', 'open hardware', 'cern-ohl', 'tapr', 'solderpad');

  const checks: Check[] = [
    check(
      'license-file',
      'License file present',
      'A LICENSE file in the repository root clearly communicates the terms to anyone who finds the repo.',
      'must',
      6,
      licenseFilePresent ? 'present' : 'missing',
      licenseFilePresent ? 6 : 0,
      licenseFilePresent ? `Found license file` : 'No LICENSE file found',
      licenseFilePresent ? undefined : 'Add a LICENSE file to the root of your repository. Use CERN-OHL-S (strongly reciprocal), CERN-OHL-W (weakly reciprocal), or CERN-OHL-P (permissive) for hardware.',
      'https://cern-ohl.web.cern.ch/'
    ),
    check(
      'osh-license',
      'OSH-appropriate license',
      'Hardware designs need a license specifically written for physical objects, not software licenses.',
      'must',
      8,
      lic.isOsh ? 'present' : lic.isSoftware ? 'partial' : 'missing',
      lic.isOsh ? 8 : lic.isSoftware ? 3 : 0,
      lic.isOsh
        ? `Uses an OSH-appropriate license (${repo.license ?? 'detected in readme'})`
        : lic.isSoftware
          ? `Uses a software license (${repo.license}). Consider adding a hardware-specific license for design files.`
          : 'No recognizable open license detected',
      lic.isOsh ? undefined : 'Choose CERN-OHL-P, CERN-OHL-W, CERN-OHL-S, TAPR OHL, or Solderpad for hardware design files.',
      'https://choosealicense.com/licenses/'
    ),
    check(
      'license-scope',
      'Scope of openness declared',
      'State clearly which parts of the project are open (e.g. hardware files only, or hardware + firmware + docs).',
      'should',
      3,
      scopeDeclared ? 'present' : 'missing',
      scopeDeclared ? 3 : 0,
      scopeDeclared ? 'README mentions the license scope' : 'Scope of the open license not described in README',
      scopeDeclared ? undefined : 'In your README, add a short "License" section that states which files the license applies to and any third-party components that use a different license.',
    ),
    check(
      'license-headers',
      'License/SPDX headers in source files',
      'CERN-OHL v2 requires a license notice at the start of each source file and a Source Location identifier.',
      'nice',
      3,
      licenseHeadersPresent ? 'present' : 'missing',
      licenseHeadersPresent ? 3 : 0,
      licenseHeadersPresent ? 'SPDX identifiers detected' : 'No SPDX headers found',
      licenseHeadersPresent ? undefined : 'Add SPDX-License-Identifier headers to your design files. Example: // SPDX-License-Identifier: CERN-OHL-S-2.0',
      'https://spdx.dev/ids/'
    ),
  ];

  const earnedPoints = checks.reduce((s, c) => s + c.earnedPoints, 0);
  const maxPoints = checks.reduce((s, c) => s + c.maxPoints, 0);

  return { id: 'licensing', name: 'Legal & Licensing', icon: 'Scale', description: 'License choice and coverage', maxPoints, earnedPoints, checks };
}

function buildDesignFiles(repo: RepoInfo): Category {
  const files = repo.files;
  const readme = repo.readmeContent;

  const hasNativeCad = hasFileByExtension(files, ...NATIVE_CAD_EXTENSIONS);
  const hasExports = hasFileByExtension(files, ...EXPORT_EXTENSIONS);
  const hasBomFile = hasFile(files, 'bom', 'bill-of-material', 'bill_of_material', 'parts');
  const bomInReadme = readmeContains(readme, 'bill of material', 'bom', 'parts list', 'component list');
  const hasReleases = repo.hasReleases;
  const hasTags = repo.hasTags;

  // Detect what CAD tools are used for detail message
  const cadTools: string[] = [];
  if (hasFileByExtension(files, '.kicad_sch', '.kicad_pcb')) cadTools.push('KiCad');
  if (hasFileByExtension(files, '.fcstd')) cadTools.push('FreeCAD');
  if (hasFileByExtension(files, '.f3d')) cadTools.push('Fusion 360');
  if (hasFileByExtension(files, '.sch', '.brd')) cadTools.push('Eagle');
  if (hasFileByExtension(files, '.scad')) cadTools.push('OpenSCAD');
  if (hasFileByExtension(files, '.schdoc', '.pcbdoc')) cadTools.push('Altium');

  const checks: Check[] = [
    check(
      'native-cad',
      'Native/editable CAD source files',
      'The "preferred format for making changes" per OSHWA. Without source files, nobody can modify the design.',
      'must',
      8,
      hasNativeCad ? 'present' : 'missing',
      hasNativeCad ? 8 : 0,
      hasNativeCad ? `Found native CAD files${cadTools.length ? ` (${cadTools.join(', ')})` : ''}` : 'No native CAD files detected',
      hasNativeCad ? undefined : 'Include the native project files from your CAD tool (e.g. .kicad_sch + .kicad_pcb for KiCad, .FCStd for FreeCAD, .scad for OpenSCAD). Exporting to PDF/STEP alone is not sufficient for open source hardware.',
      'https://oshwa.org/resources/open-source-hardware-definition/'
    ),
    check(
      'export-formats',
      'Exported/neutral formats',
      'Gerbers, STEP, DXF, STL, or PDF let people view and manufacture without owning the original CAD tool.',
      'should',
      5,
      hasExports ? 'present' : 'missing',
      hasExports ? 5 : 0,
      hasExports ? 'Neutral export formats found (Gerbers, STL, DXF, or similar)' : 'No common export formats found',
      hasExports ? undefined : 'Export Gerber files (for PCBs), STL files (for 3D parts), DXF (for laser cutting), or STEP for mechanical assemblies.',
    ),
    check(
      'bom',
      'Bill of Materials (BOM)',
      'A BOM lists every component with part numbers and quantities, making the design reproducible.',
      'must',
      7,
      hasBomFile ? 'present' : bomInReadme ? 'partial' : 'missing',
      hasBomFile ? 7 : bomInReadme ? 3 : 0,
      hasBomFile ? 'BOM file found' : bomInReadme ? 'BOM appears to be in the README (consider a dedicated BOM file)' : 'No BOM file found',
      hasBomFile ? undefined : 'Add a bom.csv (or bom.xlsx) listing each component with: quantity, reference designator, value, manufacturer part number, and a supplier link.',
    ),
    check(
      'versioned-releases',
      'Versioned releases or tags',
      'Tagged versions allow people to reproduce a specific known-good state of the design.',
      'should',
      5,
      hasReleases ? 'present' : hasTags ? 'partial' : 'missing',
      hasReleases ? 5 : hasTags ? 3 : 0,
      hasReleases ? `${repo.releaseCount} release(s) found` : hasTags ? 'Git tags found but no formal GitHub releases' : 'No releases or tags found',
      hasReleases ? undefined : 'Create a GitHub release for each significant version. Include the release package (zipped design files) and a description of changes.',
    ),
  ];

  const earnedPoints = checks.reduce((s, c) => s + c.earnedPoints, 0);
  const maxPoints = checks.reduce((s, c) => s + c.maxPoints, 0);

  return { id: 'design-files', name: 'Source Design Files', icon: 'Cpu', description: 'CAD sources, exports, and BOM', maxPoints, earnedPoints, checks };
}

function buildManufacturing(repo: RepoInfo): Category {
  const files = repo.files;
  const readme = repo.readmeContent;

  const hasManufacturingFiles =
    hasFileByExtension(files, '.gbr', '.gtl', '.gbl', '.gts', '.gbs', '.gko', '.drl', '.xln', '.excellon') ||
    hasFile(files, 'gerber', 'gerbers') ||
    (hasFileByExtension(files, '.zip') && hasFile(files, 'gerber', 'fab', 'manufacture', 'production', 'pcb'));

  const hasGcode = hasFileByExtension(files, '.gcode', '.nc', '.ngc', '.tap');
  const hasStl = hasFileByExtension(files, '.stl');

  const hasInstructionFile = hasFile(
    files,
    'assembly', 'build', 'instruction', 'manual', 'how-to', 'howto', 'getting-started', 'construction'
  );
  const assemblyInReadme = readmeContains(readme,
    'assembly', 'how to build', 'building', 'soldering', 'step by step', 'step-by-step',
    'getting started', 'installation', 'setup'
  );

  const imageExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
  const hasImages = hasFileByExtension(files, ...imageExts);
  const readmeHasImages = readme.includes('![') || readme.includes('<img');

  const hasCostInfo = readmeContains(readme, 'cost', 'price', 'budget', 'bom cost', '€', '$', 'eur', 'usd', 'approx');

  const anyManufFile = hasManufacturingFiles || hasGcode || hasStl;

  const checks: Check[] = [
    check(
      'manufacturing-files',
      'Manufacturing output files',
      'Gerbers, G-code, STL, or similar files let someone order or produce parts without CAD software.',
      'must',
      6,
      anyManufFile ? 'present' : 'missing',
      anyManufFile ? 6 : 0,
      anyManufFile
        ? `Found: ${[hasManufacturingFiles && 'Gerbers/PCB', hasGcode && 'G-code', hasStl && 'STL'].filter(Boolean).join(', ')}`
        : 'No manufacturing output files detected',
      anyManufFile ? undefined : 'For PCBs: export Gerber + drill files. For 3D parts: export STL files. For CNC/laser: export DXF or G-code. These files enable others to manufacture without CAD software.',
    ),
    check(
      'assembly-instructions',
      'Assembly / build instructions',
      'Step-by-step instructions make it possible for someone to reproduce the hardware.',
      'must',
      8,
      hasInstructionFile ? 'present' : assemblyInReadme ? 'partial' : 'missing',
      hasInstructionFile ? 8 : assemblyInReadme ? 4 : 0,
      hasInstructionFile ? 'Dedicated assembly/build instruction file found' : assemblyInReadme ? 'Assembly info appears to be in the README' : 'No assembly instructions found',
      hasInstructionFile ? undefined : 'Create an ASSEMBLY.md (or docs/assembly.md) with numbered steps, photos at each stage, a tools list, and estimated time to build.',
    ),
    check(
      'hardware-photos',
      'Photos of the built hardware',
      'Real photos prove the design works and help others verify they\'ve built it correctly.',
      'should',
      6,
      (hasImages && readmeHasImages) ? 'present' : (hasImages || readmeHasImages) ? 'partial' : 'missing',
      (hasImages && readmeHasImages) ? 6 : (hasImages || readmeHasImages) ? 3 : 0,
      hasImages ? 'Image files found in repository' : 'No images detected in repository or README',
      (hasImages && readmeHasImages) ? undefined : 'Add photos of the assembled hardware to your README. Top-down PCB photos, assembly photos, and a photo of the working device all help.',
    ),
    check(
      'cost-info',
      'Cost estimate or sourcing info',
      'Knowing the approximate cost helps researchers decide if the project is feasible for them.',
      'nice',
      0,
      hasCostInfo ? 'present' : 'missing',
      0, // informational, no points
      hasCostInfo ? 'Cost or pricing information found' : 'No cost estimate found',
      hasCostInfo ? undefined : 'Add an approximate total cost (BOM cost) and links to suggested suppliers to make reproduction easier.',
    ),
  ];

  const earnedPoints = checks.reduce((s, c) => s + c.earnedPoints, 0);
  const maxPoints = checks.reduce((s, c) => s + c.maxPoints, 0);

  return { id: 'manufacturing', name: 'Manufacturing & Reproducibility', icon: 'Wrench', description: 'Files and instructions to reproduce the hardware', maxPoints, earnedPoints, checks };
}

function buildDocumentation(repo: RepoInfo): Category {
  const files = repo.files;
  const readme = repo.readmeContent;

  const hasReadme = readme.length > 100;
  const readmeIsRich = readme.length > 1500;

  const hasDescription = readmeIsRich || (repo.description !== null && repo.description.length > 20);

  const hasGettingStarted = readmeContains(readme,
    'getting started', 'quickstart', 'quick start', 'how to use', 'usage', 'installation', 'setup'
  );

  const hasChangelog = hasFile(files, 'changelog', 'changes', 'history', 'release-notes') ||
    readmeContains(readme, 'changelog', 'version history', 'release notes', '## v', '# v');

  const hasOkhManifest = hasFile(files, 'okh.yml', 'okh.yaml', 'okh.toml');

  const hasDocs = hasFile(files, '/docs/', '/documentation/', '/wiki/');

  const wordCount = readme.split(/\s+/).length;

  const checks: Check[] = [
    check(
      'readme',
      'README file',
      'The README is the front door of the project — it must exist and contain meaningful content.',
      'must',
      3,
      hasReadme ? (readmeIsRich ? 'present' : 'partial') : 'missing',
      hasReadme ? (readmeIsRich ? 3 : 1) : 0,
      hasReadme ? `README found (≈${wordCount} words)` : 'No README found',
      hasReadme && !readmeIsRich ? 'Your README exists but is short. Expand it with a project overview, key features, and basic usage information.' :
        !hasReadme ? 'Add a README.md to the root of your repository.' : undefined,
    ),
    check(
      'project-description',
      'Clear project description',
      'The README should explain what the hardware does, why it exists, and who it\'s for.',
      'must',
      4,
      hasDescription ? 'present' : 'missing',
      hasDescription ? 4 : 0,
      hasDescription ? 'Project description found' : 'Project description is missing or very brief',
      hasDescription ? undefined : 'Add an introductory section to your README: what the device does, what problem it solves, and the intended use case or audience.',
    ),
    check(
      'getting-started',
      'Getting started / usage section',
      'New users need to know how to set up and use the hardware from the README.',
      'should',
      4,
      hasGettingStarted ? 'present' : 'missing',
      hasGettingStarted ? 4 : 0,
      hasGettingStarted ? 'Getting started or usage section found' : 'No getting started section detected',
      hasGettingStarted ? undefined : 'Add a "Getting Started" section to your README that walks through what someone needs and how to begin using your hardware.',
    ),
    check(
      'changelog',
      'Changelog / version history',
      'A changelog shows what changed between versions and is required for CERN-OHL v2 compliance.',
      'should',
      5,
      hasChangelog ? 'present' : 'missing',
      hasChangelog ? 5 : 0,
      hasChangelog ? 'Changelog or version history found' : 'No changelog found',
      hasChangelog ? undefined : 'Add a CHANGELOG.md listing what changed in each version. Format suggestion: ## v1.1.0 (2024-01-15) followed by bullet points.',
      'https://keepachangelog.com/'
    ),
    check(
      'okh-manifest',
      'Open Know-How (OKH) manifest',
      'An okh.yml makes your project machine-readable and discoverable in OSH search engines.',
      'nice',
      4,
      hasOkhManifest ? 'present' : 'missing',
      hasOkhManifest ? 4 : 0,
      hasOkhManifest ? 'OKH manifest file found' : 'No OKH manifest (okh.yml) found',
      hasOkhManifest ? undefined : 'Add an okh.yml manifest to make your project discoverable. Use the generator at https://form.openknowhow.org/',
      'https://github.com/OPEN-NEXT/OKH-LOSH'
    ),
  ];

  const earnedPoints = checks.reduce((s, c) => s + c.earnedPoints, 0);
  const maxPoints = checks.reduce((s, c) => s + c.maxPoints, 0);

  return { id: 'documentation', name: 'Project Documentation', icon: 'FileText', description: 'README quality, changelog, and metadata', maxPoints, earnedPoints, checks };
}

function buildFirmware(repo: RepoInfo): Category {
  const files = repo.files;
  const readme = repo.readmeContent;

  const hasFirmwareFolder = FIRMWARE_FOLDERS.some(folder =>
    files.some(f => f.toLowerCase().startsWith(folder + '/') || f.toLowerCase().includes('/' + folder + '/'))
  );

  const hasFirmwareFiles = hasFileByExtension(files, ...FIRMWARE_EXTENSIONS) || hasFirmwareFolder;

  // If no firmware detected at all, mark as N/A
  if (!hasFirmwareFiles) {
    const naChecks: Check[] = [
      check('firmware-source', 'Firmware source code', 'Source code for microcontrollers or computers controlling the hardware.', 'should', 4, 'na', 0, 'No firmware detected — if this hardware has no embedded code, this pillar does not apply.'),
      check('firmware-license', 'Open source software license', 'OSI-approved license for any firmware or software.', 'should', 3, 'na', 0),
      check('firmware-instructions', 'Programming/flashing instructions', 'How to compile and flash the firmware onto the hardware.', 'should', 3, 'na', 0),
    ];
    return { id: 'firmware', name: 'Software & Firmware', icon: 'Code', description: 'Firmware source code and documentation', maxPoints: 10, earnedPoints: 0, checks: naChecks };
  }

  const hasOpenLicense = hasFile(files, 'license', 'licence') ||
    readmeContains(readme, 'mit license', 'apache license', 'gpl', 'lgpl', 'bsd license', 'open source');

  const hasFlashingInstructions = readmeContains(readme,
    'flash', 'upload', 'program', 'burn', 'avrdude', 'arduino ide', 'platformio', 'idf', 'esptool',
    'programming', 'firmware upload', 'pio run'
  );

  const checks: Check[] = [
    check(
      'firmware-source',
      'Firmware source code',
      'Source code for microcontrollers or computers controlling the hardware.',
      'must',
      4,
      hasFirmwareFiles ? 'present' : 'missing',
      hasFirmwareFiles ? 4 : 0,
      hasFirmwareFiles ? 'Firmware/code files found' : 'No firmware source files detected',
    ),
    check(
      'firmware-license',
      'Open source software license',
      'OSI-approved license for any firmware or software (MIT, Apache 2.0, GPL, etc.).',
      'must',
      3,
      hasOpenLicense ? 'present' : 'missing',
      hasOpenLicense ? 3 : 0,
      hasOpenLicense ? 'Open source license found' : 'No software license detected',
      hasOpenLicense ? undefined : 'Add an OSI-approved open source license for your firmware. MIT or Apache 2.0 are common choices.',
      'https://choosealicense.com/'
    ),
    check(
      'firmware-instructions',
      'Programming/flashing instructions',
      'How to compile and flash the firmware onto the hardware.',
      'should',
      3,
      hasFlashingInstructions ? 'present' : 'missing',
      hasFlashingInstructions ? 3 : 0,
      hasFlashingInstructions ? 'Programming/flashing instructions found' : 'No programming instructions detected',
      hasFlashingInstructions ? undefined : 'Add a section explaining how to compile and flash the firmware, including required tools and any configuration steps.',
    ),
  ];

  const earnedPoints = checks.reduce((s, c) => s + c.earnedPoints, 0);
  const maxPoints = checks.reduce((s, c) => s + c.maxPoints, 0);

  return { id: 'firmware', name: 'Software & Firmware', icon: 'Code', description: 'Firmware source code and documentation', maxPoints, earnedPoints, checks };
}

function buildCommunity(repo: RepoInfo): Category {
  const files = repo.files;
  const readme = repo.readmeContent;

  const hasContributing = hasFile(files, 'contributing');
  const hasCommunityChannels = readmeContains(readme,
    'discord', 'slack', 'telegram', 'forum', 'mailing list', 'gitter', 'matrix', 'element',
    'chat', 'community', 'discuss'
  );
  const hasWebsite = !!repo.homepage;
  const hasActiveIssues = repo.hasIssues && repo.openIssuesCount > 0;

  const checks: Check[] = [
    check(
      'contributing',
      'Contributing guidelines',
      'A CONTRIBUTING.md file tells potential collaborators how to submit improvements.',
      'should',
      2,
      hasContributing ? 'present' : 'missing',
      hasContributing ? 2 : 0,
      hasContributing ? 'CONTRIBUTING.md found' : 'No contributing guidelines found',
      hasContributing ? undefined : 'Add a CONTRIBUTING.md explaining how others can report issues, suggest improvements, or submit designs.',
    ),
    check(
      'community-channels',
      'Community communication channels',
      'A forum, Discord, or mailing list gives users a place to ask questions and share builds.',
      'nice',
      2,
      hasCommunityChannels ? 'present' : 'missing',
      hasCommunityChannels ? 2 : 0,
      hasCommunityChannels ? 'Community channels mentioned in README' : 'No community channels found',
      hasCommunityChannels ? undefined : 'Link to a community space in your README — even a GitHub Discussions page or a Hackaday project page is a good start.',
    ),
    check(
      'project-website',
      'Project website',
      'A website or GitHub Pages provides a more approachable entry point than the repository.',
      'nice',
      1,
      hasWebsite ? 'present' : 'missing',
      hasWebsite ? 1 : 0,
      hasWebsite ? `Website: ${repo.homepage}` : 'No project website set',
      hasWebsite ? undefined : 'Set a homepage URL in the GitHub repository settings, or create a GitHub Pages site.',
    ),
  ];

  const earnedPoints = checks.reduce((s, c) => s + c.earnedPoints, 0);
  const maxPoints = checks.reduce((s, c) => s + c.maxPoints, 0);

  return { id: 'community', name: 'Community & Findability', icon: 'Users', description: 'Contribution guidelines and community presence', maxPoints, earnedPoints, checks };
}

// ── Main scorer ───────────────────────────────────────────────────────────────

export function scoreRepo(repo: RepoInfo): Category[] {
  return [
    buildLicensing(repo),
    buildDesignFiles(repo),
    buildManufacturing(repo),
    buildDocumentation(repo),
    buildFirmware(repo),
    buildCommunity(repo),
  ];
}
