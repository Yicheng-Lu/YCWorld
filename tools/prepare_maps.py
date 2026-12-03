"""Build compact offline GeoJSON assets from Natural Earth 5.1.2."""

import json
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAPS = ROOT / "assets" / "maps"


def rounded(value):
    if isinstance(value, list):
        if len(value) >= 2 and all(isinstance(part, (int, float)) for part in value[:2]):
            return [round(value[0], 4), round(value[1], 4), *value[2:]]
        return [rounded(part) for part in value]
    return value


def bounds(geometry):
    coordinates = geometry.get("coordinates", [])
    stack = [coordinates]
    min_lon = min_lat = float("inf")
    max_lon = max_lat = float("-inf")
    while stack:
        item = stack.pop()
        if isinstance(item, list) and len(item) >= 2 and all(isinstance(part, (int, float)) for part in item[:2]):
            min_lon, max_lon = min(min_lon, item[0]), max(max_lon, item[0])
            min_lat, max_lat = min(min_lat, item[1]), max(max_lat, item[1])
        elif isinstance(item, list):
            stack.extend(item)
    return [round(min_lon, 4), round(min_lat, 4), round(max_lon, 4), round(max_lat, 4)]


def load(name):
    return json.loads((MAPS / name).read_text(encoding="utf-8"))


def save(name, features):
    payload = {"type": "FeatureCollection", "features": features}
    (MAPS / name).write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def normalized(value):
    value = unicodedata.normalize("NFKD", value or "")
    return "".join(char for char in value if not unicodedata.combining(char)).lower().strip()


CITY_NAMES_ZH = {
    "beijing": "北京", "shanghai": "上海", "guangzhou": "广州", "shenzhen": "深圳", "wuhan": "武汉",
    "tianjin": "天津", "chongqing": "重庆", "shenyeng": "沈阳", "shenyang": "沈阳", "chengdu": "成都",
    "xian": "西安", "nanjing": "南京", "guiyang": "贵阳", "harbin": "哈尔滨", "urumqi": "乌鲁木齐",
    "changchun": "长春", "dalian": "大连", "hangzhou": "杭州", "kunming": "昆明", "taiyuan": "太原",
    "qingdao": "青岛", "jinan": "济南", "zhengzhou": "郑州", "fuzhou": "福州", "changsha": "长沙",
    "lanzhou": "兰州", "xiamen": "厦门", "shijiazhuang": "石家庄", "nanchang": "南昌", "nanning": "南宁",
    "haikou": "海口", "baotou": "包头", "hefei": "合肥", "suzhou": "苏州", "ningbo": "宁波",
    "hohhot": "呼和浩特", "luoyang": "洛阳", "wuxi": "无锡", "quanzhou": "泉州", "shantou": "汕头",
    "yantai": "烟台", "sanya": "三亚", "lhasa": "拉萨", "zhuhai": "珠海", "foshan": "佛山",
    "dongguan": "东莞", "wenzhou": "温州", "nanchong": "南充", "mianyang": "绵阳", "xuzhou": "徐州",
    "zibo": "淄博", "zhangzhou": "漳州", "linxia": "临夏", "jinxi": "锦西", "shantou": "汕头",
    "wuhu": "芜湖", "yichang": "宜昌", "yichun": "伊春", "qujing": "曲靖", "xining": "西宁",
    "weihai": "威海", "jiaxing": "嘉兴", "shaoxing": "绍兴", "jinhua": "金华", "taizhou": "台州",
    "maanshan": "马鞍山", "zhumadian": "驻马店", "shiyan": "十堰", "jingzhou": "荆州", "xianyang": "咸阳",
    "nanyang": "南阳", "tianshui": "天水", "ankang": "安康", "xiangyang": "襄阳",
    "yueyang": "岳阳", "zhuzhou": "株洲", "hengyang": "衡阳", "baoji": "宝鸡",
    "weinan": "渭南", "yuncheng": "运城", "linfen": "临汾", "datong": "大同",
    "xingtai": "邢台", "handan": "邯郸", "tangshan": "唐山", "qinhuangdao": "秦皇岛",
    "langfang": "廊坊", "cangzhou": "沧州", "anyang": "安阳", "kaifeng": "开封",
    "tokyo": "东京", "osaka": "大阪", "kyoto": "京都", "seoul": "首尔", "busan": "釜山",
    "bangkok": "曼谷", "singapore": "新加坡", "kuala lumpur": "吉隆坡", "new york": "纽约",
    "los angeles": "洛杉矶", "san francisco": "旧金山", "chicago": "芝加哥", "london": "伦敦",
    "paris": "巴黎", "rome": "罗马", "madrid": "马德里", "berlin": "柏林", "moscow": "莫斯科",
    "dubai": "迪拜", "istanbul": "伊斯坦布尔", "cairo": "开罗", "sydney": "悉尼", "melbourne": "墨尔本",
    "toronto": "多伦多", "vancouver": "温哥华", "mexico city": "墨西哥城", "buenos aires": "布宜诺斯艾利斯",
    "rio de janeiro": "里约热内卢", "hong kong": "香港", "macau": "澳门", "taipei": "台北",
}


countries = load("ne_50m_admin_0_countries.geojson")["features"]
world = []
for feature in countries:
    props = feature["properties"]
    geometry = feature.get("geometry")
    if not geometry:
        continue
    label_rank = props.get("LABELRANK")
    try:
        label_rank = int(label_rank)
    except (TypeError, ValueError):
        label_rank = 99
    world.append({
        "type": "Feature",
        "properties": {
            "name": props.get("ADMIN", ""),
            "name_zh": props.get("NAME_ZH", ""),
            "code": props.get("ADM0_A3", ""),
            "label_x": props.get("LABEL_X"),
            "label_y": props.get("LABEL_Y"),
            "label_rank": label_rank,
            "bounds": bounds(geometry),
        },
        "geometry": {"type": geometry["type"], "coordinates": rounded(geometry["coordinates"])},
    })
save("world-countries.json", world)

admin1 = load("ne_50m_admin_1_states_provinces.geojson")["features"]
china = []
world_provinces = []
province_names = {}
province_aliases = {
    "xinjiang uygur": "新疆", "xinjiang uygur zizhiqu": "新疆", "tibet": "西藏",
    "xizang": "西藏", "inner mongolia": "内蒙古", "nei mongol": "内蒙古",
    "ningxia hui": "宁夏", "guangxi zhuang": "广西", "guangdong": "广东",
    "beijing": "北京", "shanghai": "上海", "tianjin": "天津", "chongqing": "重庆",
}
for feature in admin1:
    props = feature["properties"]
    geometry = feature.get("geometry")
    if not geometry:
        continue
    province_en = props.get("name_en") or props.get("name", "")
    country_code = props.get("adm0_a3") or ""
    province = {
        "type": "Feature",
        "properties": {
            "name": province_en,
            "name_zh": props.get("name_zh", ""),
            "label_x": props.get("longitude"),
            "label_y": props.get("latitude"),
            "label_rank": props.get("labelrank", 9),
            "country_code": country_code,
            "bounds": bounds(geometry),
        },
        "geometry": {"type": geometry["type"], "coordinates": rounded(geometry["coordinates"])},
    }
    world_provinces.append(province)
    if country_code == "CHN":
        province_key = normalized(province_en)
        province_names[province_key] = props.get("name_zh", "") or province_aliases.get(province_key, "")
        if not province_names[province_key]:
            province_names[province_key] = next((zh for alias, zh in province_aliases.items() if province_key.startswith(alias)), "")
        china.append(province)
save("china-provinces.json", china)
save("world-provinces.json", world_provinces)

country_names_zh = {feature["properties"].get("ADM0_A3"): feature["properties"].get("NAME_ZH", "") for feature in countries}
country_aliases_zh = {
    "gibraltar": "直布罗陀", "south sudan": "南苏丹",
    "svalbard and jan mayen islands": "斯瓦尔巴和扬马延", "tokelau": "托克劳",
}
city_names_zh = load("city-names-zh.json")
cities = []
for feature in load("ne_10m_populated_places_simple.geojson")["features"]:
    props = feature["properties"]
    geometry = feature.get("geometry")
    if not geometry or geometry.get("type") != "Point":
        continue
    name = props.get("name") or props.get("nameascii") or ""
    if not name:
        continue
    country_code = props.get("adm0_a3") or ""
    province = props.get("adm1name") or ""
    try:
        latitude = float(props.get("latitude"))
        longitude = float(props.get("longitude"))
        min_zoom = float(props.get("min_zoom") or 9)
        population = int(props.get("pop_max") or 0)
    except (TypeError, ValueError):
        continue
    cities.append({
        "type": "Feature",
        "properties": {
            "name": name,
            "name_zh": city_names_zh.get(str(props.get("ne_id")), "") or CITY_NAMES_ZH.get(normalized(name), ""),
            "country": props.get("adm0name") or "",
            "country_zh": country_names_zh.get(country_code, "") or country_aliases_zh.get(normalized(props.get("adm0name") or ""), ""),
            "country_code": country_code,
            "province": province,
            "province_zh": province_names.get(normalized(province), "") or next((zh for alias, zh in province_aliases.items() if normalized(province).startswith(alias)), ""),
            "population": population,
            "min_zoom": min_zoom,
            "class": props.get("featurecla") or "Populated place",
        },
        "geometry": {"type": "Point", "coordinates": [round(longitude, 4), round(latitude, 4)]},
    })
cities.sort(key=lambda city: city["properties"]["population"], reverse=True)
save("cities.json", cities)
print(f"Built {len(world)} countries, {len(world_provinces)} world admin-1 areas, {len(china)} China provinces, and {len(cities)} city labels.")
