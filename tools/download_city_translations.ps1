$ErrorActionPreference = 'Stop'
$base = 'https://services.arcgis.com/0xnwbwUttaTjns4i/ArcGIS/rest/services/Natural_Earth_quick_start/FeatureServer/5/query'
$translations = [ordered]@{}
$offset = 0
$pageSize = 2000
do {
    $uri = "${base}?where=1%3D1&outFields=NE_ID,NAME_ZH&returnGeometry=false&resultOffset=$offset&resultRecordCount=$pageSize&f=json"
    $page = Invoke-RestMethod -Uri $uri -TimeoutSec 60
    foreach ($feature in $page.features) {
        $attributes = $feature.attributes
        if ($attributes.NE_ID -and $attributes.NAME_ZH) {
            $translations[[string]$attributes.NE_ID] = $attributes.NAME_ZH
        }
    }
    $count = @($page.features).Count
    $offset += $count
} while ($count -eq $pageSize)

$output = Join-Path $PSScriptRoot '..\assets\maps\city-names-zh.json'
$json = ConvertTo-Json -InputObject $translations -Depth 4 -Compress
[System.IO.File]::WriteAllText((Resolve-Path (Join-Path $PSScriptRoot '..\assets\maps')).Path + '\city-names-zh.json', $json, [System.Text.UTF8Encoding]::new($false))
Write-Host "Saved $($translations.Count) Chinese populated-place names from $offset records to $output"
