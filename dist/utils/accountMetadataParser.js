import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
// Get the directory of the current module (works with ES modules)
let __filename;
let __dirname;
try {
    __filename = fileURLToPath(import.meta.url);
    __dirname = dirname(__filename);
}
catch (e) {
    // Fallback for CommonJS or if import.meta.url is not available
    __dirname = process.cwd();
}
/**
 * Get the project root directory
 * Tries multiple strategies to find the project root
 */
function getProjectRoot() {
    // Strategy 1: Check if CSV files exist in process.cwd() (most common case)
    const cwd = process.cwd();
    const accountCsvInCwd = path.join(cwd, 'Ravi_ExportedMetadata_Account.csv');
    if (fs.existsSync(accountCsvInCwd)) {
        console.error(`✓ Found CSV files in cwd: ${cwd}`);
        return cwd;
    }
    // Strategy 2: Check if we're in dist folder, go up one level
    if (__dirname.includes('dist')) {
        const distIndex = __dirname.indexOf('dist');
        const parentDir = __dirname.substring(0, distIndex - 1);
        const accountCsvInParent = path.join(parentDir, 'Ravi_ExportedMetadata_Account.csv');
        if (fs.existsSync(accountCsvInParent)) {
            console.error(`✓ Found CSV files in parent of dist: ${parentDir}`);
            return parentDir;
        }
    }
    // Strategy 3: Go up from __dirname to find project root (max 5 levels up)
    let currentDir = __dirname;
    let levelsUp = 0;
    while (currentDir !== path.dirname(currentDir) && levelsUp < 5) {
        const testPath = path.join(currentDir, 'Ravi_ExportedMetadata_Account.csv');
        if (fs.existsSync(testPath)) {
            console.error(`✓ Found CSV files by traversing up: ${currentDir}`);
            return currentDir;
        }
        currentDir = path.dirname(currentDir);
        levelsUp++;
    }
    // Strategy 4: Try common project root patterns
    const commonRoots = [
        path.resolve(cwd),
        path.resolve(__dirname, '..', '..'),
        path.resolve(__dirname, '..'),
    ];
    for (const root of commonRoots) {
        const testPath = path.join(root, 'Ravi_ExportedMetadata_Account.csv');
        if (fs.existsSync(testPath)) {
            console.error(`✓ Found CSV files in common root: ${root}`);
            return root;
        }
    }
    // Fallback to cwd (even if CSV not found, return it for error message)
    console.error(`⚠ Using fallback cwd: ${cwd}`);
    return cwd;
}
// Cache metadata per dimension type
const metadataCache = {};
/**
 * Parse CSV line handling quoted fields
 */
function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        const nextChar = line[i + 1];
        if (char === '"') {
            if (inQuotes && nextChar === '"') {
                // Escaped quote
                current += '"';
                i++; // Skip next quote
            }
            else {
                // Toggle quote state
                inQuotes = !inQuotes;
            }
        }
        else if (char === ',' && !inQuotes) {
            // Field separator
            result.push(current.trim());
            current = '';
        }
        else {
            current += char;
        }
    }
    // Add last field
    result.push(current.trim());
    return result;
}
/**
 * Load and parse dimension metadata CSV file
 */
export function loadDimensionMetadata(dimensionName, filePath) {
    const normalizedDimension = dimensionName.toLowerCase();
    // Use cached metadata if available and file path hasn't changed
    if (metadataCache[normalizedDimension] &&
        (!filePath || metadataCache[normalizedDimension].filePath === filePath)) {
        return metadataCache[normalizedDimension].metadata;
    }
    // Determine the file path based on dimension name
    let csvPath;
    let memberKeyField;
    if (normalizedDimension === 'account') {
        csvPath = filePath || path.join(getProjectRoot(), 'Ravi_ExportedMetadata_Account.csv');
        memberKeyField = 'Account';
    }
    else if (normalizedDimension === 'entity') {
        csvPath = filePath || path.join(getProjectRoot(), 'Ravi_ExportedMetadata_Entity.csv');
        memberKeyField = 'Entity';
    }
    else {
        console.error(`Unsupported dimension for metadata parsing: ${dimensionName}`);
        return {};
    }
    if (!fs.existsSync(csvPath)) {
        console.error(`❌ ${dimensionName} metadata file not found: ${csvPath}`);
        console.error(`   Current working directory: ${process.cwd()}`);
        console.error(`   Project root: ${getProjectRoot()}`);
        console.error(`   Looking for file: ${csvPath}`);
        // Try alternative paths
        const projectRoot = getProjectRoot();
        const altPaths = [
            path.join(projectRoot, `Ravi_ExportedMetadata_${dimensionName === 'account' ? 'Account' : 'Entity'}.csv`),
            path.join(__dirname, '..', '..', `Ravi_ExportedMetadata_${dimensionName === 'account' ? 'Account' : 'Entity'}.csv`),
            path.join(process.cwd(), `Ravi_ExportedMetadata_${dimensionName === 'account' ? 'Account' : 'Entity'}.csv`),
            // Try absolute path from project root
            path.resolve(projectRoot, `Ravi_ExportedMetadata_${dimensionName === 'account' ? 'Account' : 'Entity'}.csv`),
        ];
        let foundPath = null;
        for (const altPath of altPaths) {
            console.error(`   Checking: ${altPath}`);
            if (fs.existsSync(altPath)) {
                console.error(`   ✓ Found alternative path: ${altPath}`);
                foundPath = altPath;
                break;
            }
        }
        if (foundPath) {
            csvPath = foundPath;
        }
        else {
            console.error(`   ✗ File not found in any of the checked paths`);
            return {};
        }
    }
    try {
        console.error(`📖 Reading CSV file: ${csvPath}`);
        const fileContent = fs.readFileSync(csvPath, 'utf-8');
        const lines = fileContent.split(/\r?\n/).filter(line => line.trim());
        console.error(`   File size: ${fileContent.length} bytes`);
        console.error(`   Total lines: ${lines.length}`);
        if (lines.length < 2) {
            console.error(`❌ CSV file is empty or has no data rows (only ${lines.length} line(s))`);
            return {};
        }
        // Parse header
        const headers = parseCSVLine(lines[0]);
        console.error(`   CSV headers found: ${headers.length} columns`);
        console.error(`   First few headers: ${headers.slice(0, 5).join(', ')}...`);
        const metadata = {};
        // Find the index of the member key field (Account or Entity)
        const memberKeyIndex = headers.indexOf(memberKeyField);
        if (memberKeyIndex === -1) {
            console.error(`❌ Key field "${memberKeyField}" not found in CSV headers`);
            console.error(`   Available headers: ${headers.join(', ')}`);
            console.error(`   Looking for: "${memberKeyField}"`);
            return {};
        }
        console.error(`   ✓ Found key field "${memberKeyField}" at index ${memberKeyIndex}`);
        // Parse data rows
        let parsedCount = 0;
        let skippedCount = 0;
        for (let i = 1; i < lines.length; i++) {
            const values = parseCSVLine(lines[i]);
            if (values.length === 0 || !values[memberKeyIndex] || values[memberKeyIndex].trim() === '') {
                skippedCount++;
                continue; // Skip empty rows
            }
            const memberMetadata = {};
            // Map values to headers
            headers.forEach((header, index) => {
                memberMetadata[header] = values[index] || '';
            });
            const memberName = values[memberKeyIndex].trim();
            if (memberName) {
                metadata[memberName] = memberMetadata;
                parsedCount++;
                // Log first few entries for debugging
                if (parsedCount <= 3) {
                    console.error(`   Entry ${parsedCount}: "${memberName}" (parent: ${memberMetadata.Parent || 'none'})`);
                }
            }
        }
        console.error(`   Parsed ${parsedCount} entries, skipped ${skippedCount} empty rows`);
        // Cache the result
        metadataCache[normalizedDimension] = {
            metadata,
            filePath: csvPath
        };
        const entryCount = Object.keys(metadata).length;
        console.error(`✓ Loaded ${entryCount} ${dimensionName} metadata entries from ${csvPath}`);
        if (entryCount === 0) {
            console.error(`⚠ Warning: CSV file exists but no entries were parsed. Check file format.`);
        }
        return metadata;
    }
    catch (error) {
        console.error(`❌ Error parsing ${dimensionName} metadata CSV: ${error.message}`);
        console.error(`   File path: ${csvPath}`);
        console.error(`   Error stack: ${error.stack}`);
        return {};
    }
}
/**
 * Enhance member data with metadata from CSV
 */
export function enhanceMembersWithMetadata(membersResponse, dimensionName, metadataFilePath) {
    const metadata = loadDimensionMetadata(dimensionName, metadataFilePath);
    if (!membersResponse || !membersResponse.items || !Array.isArray(membersResponse.items)) {
        return membersResponse;
    }
    // Determine the member key field based on dimension
    const normalizedDimension = dimensionName.toLowerCase();
    const memberKeyField = normalizedDimension === 'account' ? 'Account' :
        normalizedDimension === 'entity' ? 'Entity' :
            dimensionName;
    // Create enhanced items array
    const enhancedItems = membersResponse.items.map((member) => {
        const memberName = member.name || member.id || member.member;
        const memberMetadata = memberName ? metadata[memberName] : null;
        if (!memberMetadata) {
            return member; // Return original if no metadata found
        }
        // Build metadata object with normalized keys
        const normalizedMetadata = {};
        Object.entries(memberMetadata).forEach(([key, value]) => {
            const normalizedKey = key.replace(/\s+/g, '_').replace(/[()]/g, '').toLowerCase();
            normalizedMetadata[normalizedKey] = value;
        });
        // Merge metadata into member object
        return {
            ...member,
            metadata: {
                parent: memberMetadata.Parent || member.parent,
                alias: memberMetadata['Alias: Default'] || member.alias,
                description: memberMetadata.Description || member.description,
                dataStorage: memberMetadata['Data Storage'],
                dataType: memberMetadata['Data Type'],
                hierarchyType: memberMetadata['Hierarchy Type'],
                uuid: memberMetadata.UUID,
                dataId: memberMetadata['Data Id'],
                formula: memberMetadata.Formula,
                formulaDescription: memberMetadata['Formula Description'],
                // Account-specific fields
                ...(normalizedDimension === 'account' && {
                    accountType: memberMetadata['Account Type'],
                    timeBalance: memberMetadata['Time Balance'],
                    aggregationConsol: memberMetadata['Aggregation (Consol)'],
                    dataStorageConsol: memberMetadata['Data Storage (Consol)'],
                    intercompanyAccount: memberMetadata['Intercompany Account'],
                }),
                // Entity-specific fields
                ...(normalizedDimension === 'entity' && {
                    baseCurrency: memberMetadata['Base Currency'],
                    intercompanyEntity: memberMetadata['Intercompany Entity'],
                }),
                // Include all other metadata fields with normalized keys
                ...normalizedMetadata
            },
            // Override common fields if metadata provides better values
            parent: memberMetadata.Parent || member.parent,
            alias: memberMetadata['Alias: Default'] || member.alias,
            description: memberMetadata.Description || member.description,
        };
    });
    const defaultFileName = normalizedDimension === 'account'
        ? 'Ravi_ExportedMetadata_Account.csv'
        : normalizedDimension === 'entity'
            ? 'Ravi_ExportedMetadata_Entity.csv'
            : `Ravi_ExportedMetadata_${dimensionName}.csv`;
    return {
        ...membersResponse,
        items: enhancedItems,
        metadataSource: metadataFilePath || defaultFileName,
        metadataCount: Object.keys(metadata).length
    };
}
/**
 * Build members response directly from CSV when API fails
 */
export function buildMembersFromCSV(dimensionName, metadataFilePath) {
    const normalizedDimension = dimensionName.toLowerCase();
    // Determine the file path if not provided
    let csvPath = metadataFilePath;
    if (!csvPath) {
        if (normalizedDimension === 'account') {
            csvPath = path.join(getProjectRoot(), 'Ravi_ExportedMetadata_Account.csv');
        }
        else if (normalizedDimension === 'entity') {
            csvPath = path.join(getProjectRoot(), 'Ravi_ExportedMetadata_Entity.csv');
        }
        else {
            return {
                items: [],
                note: `Unsupported dimension: ${dimensionName}. CSV fallback only works for Account and Entity.`
            };
        }
    }
    // Check if file exists
    if (!fs.existsSync(csvPath)) {
        const projectRoot = getProjectRoot();
        console.error(`❌ CSV file not found: ${csvPath}`);
        console.error(`   Current working directory: ${process.cwd()}`);
        console.error(`   Project root: ${projectRoot}`);
        console.error(`   Expected file: Ravi_ExportedMetadata_${dimensionName === 'account' ? 'Account' : 'Entity'}.csv`);
        // Try to find the file
        const altPaths = [
            path.join(projectRoot, `Ravi_ExportedMetadata_${dimensionName === 'account' ? 'Account' : 'Entity'}.csv`),
            path.join(process.cwd(), `Ravi_ExportedMetadata_${dimensionName === 'account' ? 'Account' : 'Entity'}.csv`),
        ];
        for (const altPath of altPaths) {
            if (fs.existsSync(altPath)) {
                console.error(`   ✓ Found file at: ${altPath}`);
                csvPath = altPath;
                break;
            }
        }
        if (!fs.existsSync(csvPath)) {
            return {
                items: [],
                note: `CSV file not found. Searched in:\n- ${csvPath}\n- ${altPaths.join('\n- ')}\n\nPlease ensure Ravi_ExportedMetadata_${dimensionName === 'account' ? 'Account' : 'Entity'}.csv exists in the project root directory.`
            };
        }
    }
    const metadata = loadDimensionMetadata(dimensionName, csvPath);
    if (Object.keys(metadata).length === 0) {
        console.error(`⚠️ No metadata loaded from CSV file: ${csvPath}`);
        return {
            items: [],
            note: `No metadata found in CSV file: ${csvPath}. File may be empty or incorrectly formatted.`
        };
    }
    // Convert metadata map to items array
    const items = Object.entries(metadata).map(([memberName, memberMetadata]) => {
        // Build normalized metadata
        const normalizedMetadata = {};
        Object.entries(memberMetadata).forEach(([key, value]) => {
            const normalizedKey = key.replace(/\s+/g, '_').replace(/[()]/g, '').toLowerCase();
            normalizedMetadata[normalizedKey] = value;
        });
        return {
            name: memberName,
            id: memberName,
            member: memberName,
            parent: memberMetadata.Parent || null,
            alias: memberMetadata['Alias: Default'] || null,
            description: memberMetadata.Description || null,
            metadata: {
                parent: memberMetadata.Parent || null,
                alias: memberMetadata['Alias: Default'] || null,
                description: memberMetadata.Description || null,
                dataStorage: memberMetadata['Data Storage'],
                dataType: memberMetadata['Data Type'],
                hierarchyType: memberMetadata['Hierarchy Type'],
                uuid: memberMetadata.UUID,
                dataId: memberMetadata['Data Id'],
                formula: memberMetadata.Formula,
                formulaDescription: memberMetadata['Formula Description'],
                // Account-specific fields
                ...(normalizedDimension === 'account' && {
                    accountType: memberMetadata['Account Type'],
                    timeBalance: memberMetadata['Time Balance'],
                    aggregationConsol: memberMetadata['Aggregation (Consol)'],
                    dataStorageConsol: memberMetadata['Data Storage (Consol)'],
                    intercompanyAccount: memberMetadata['Intercompany Account'],
                }),
                // Entity-specific fields
                ...(normalizedDimension === 'entity' && {
                    baseCurrency: memberMetadata['Base Currency'],
                    intercompanyEntity: memberMetadata['Intercompany Entity'],
                }),
                // Include all other metadata fields with normalized keys
                ...normalizedMetadata
            }
        };
    });
    const defaultFileName = normalizedDimension === 'account'
        ? 'Ravi_ExportedMetadata_Account.csv'
        : normalizedDimension === 'entity'
            ? 'Ravi_ExportedMetadata_Entity.csv'
            : `Ravi_ExportedMetadata_${dimensionName}.csv`;
    return {
        items,
        metadataSource: metadataFilePath || defaultFileName,
        metadataCount: items.length,
        note: `Members loaded from CSV file (API endpoint not available)`
    };
}
/**
 * Clear the cached metadata (useful for testing or reloading)
 */
export function clearMetadataCache(dimensionName) {
    if (dimensionName) {
        const normalizedDimension = dimensionName.toLowerCase();
        delete metadataCache[normalizedDimension];
    }
    else {
        // Clear all cached metadata
        Object.keys(metadataCache).forEach(key => delete metadataCache[key]);
    }
}
