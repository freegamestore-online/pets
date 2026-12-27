"""Works out how the lines are spoken. Called by make-voices.mjs: python3 -I say-it.py texts.json lexicon-us-en.txt jobs.json

texts.json is [[clip name, text], ...], and the word list comes with the Kokoro voice model. Words that aren't in the list, or that sound wrong, are spelled out in OWN below.
"""
import json
import re
import sys

OWN = {
    "a": "ə", "an": "ən", "the": "ðə", "to": "tə", "vet": "vˈɛt", "uv": "jˌuvˈi", "cm": "sˈɛntəmˌiɾəɹz",
    "hermann's": "hˈɜɹmənz", "horsfield's": "hˈɔɹsfˌildz", "roborovskis": "ɹˌObəɹˈɔfskiz", "moggies": "mˈɑɡiz",
    "dachshunds": "dˈɑksˌhʊndz", "exmoors": "ˈɛksmˌʊɹz", "exmoor's": "ˈɛksmˌʊɹz", "galahs": "ɡəlˈɑz", "lionhead": "lˈIənhˌɛd",
    "lionhead's": "lˈIənhˌɛdz", "marginated": "mˈɑɹʤənˌAɾᵻd", "oranda's": "əɹˈændəz", "poo": "pˈu", "pooing": "pˈuɪŋ",
    "shetland": "ʃˈɛtlənd", "russell": "ɹˈʌsəl", "russells": "ɹˈʌsəlz", "non-stick": "nˌɑnstˈɪk", "roborovski": "ɹˌObəɹˈɔfski",
    "close": "klˈOz", "lives": "lˈɪvz", "live": "lˈɪv", "used": "jˈust", "oranges": "ˈɔɹɪnʤᵻz", "dachshund": "dˈɑksˌhʊnd",
    "check-up": "ʧˈɛkˌʌp", "grown-up": "ɡɹˈOnˌʌp", "popcorning": "pˈɑpkˌɔɹnɪŋ",
}
NUMBERS = {"18": "eighteen", "20": "twenty", "22": "twenty two", "25": "twenty five", "27": "twenty seven", "40": "forty"}
VOWELS = set("AIOQWYaeiouæɑɐɔəɚɛɜɪʊʌᵻ")


def lexicon(path):
    out = {}
    for line in open(path, encoding="utf-8"):
        word, *ph = line.split()
        out.setdefault(word, "".join(ph))
    return out


def plural(ph):
    return ph + ("ᵻz" if ph[-1] in "szʃʒʧʤ" else "s" if ph[-1] in "ptkfθ" else "z")


def known(w, lex):
    """The word itself, or its shorter form with an ending added."""
    ph = OWN.get(w) or lex.get(w)
    if ph:
        return ph
    for end, stems in (("'s", [w[:-2]]), ("ies", [w[:-3] + "y"]), ("es", [w[:-2]]), ("s", [w[:-1]])):
        for stem in stems if w.endswith(end) else []:
            if stem and (OWN.get(stem) or lex.get(stem)):
                return plural(OWN.get(stem) or lex[stem])
    if w.endswith("ed") and w[:-2] in lex:
        ph = lex[w[:-2]]
        return ph + ("ᵻd" if ph[-1] in "td" else "t" if ph[-1] in "pkfθsʃʧ" else "d")
    return None


def say(text, lex, missing):
    text = text.replace("’", "'")
    for n, w in NUMBERS.items():
        text = re.sub(rf"\b{n}\b", w, text)
    parts = re.findall(r"[A-Za-z]+(?:[-'][A-Za-z]+)*|[.,!?:;]", text)
    out = []
    for i, p in enumerate(parts):
        if re.match(r"[.,!?:;]", p):
            if out:
                out[-1] += p
            continue
        w = p.lower()
        ph = known(w, lex)
        if not ph and "-" in w:
            bits = [known(b, lex) for b in w.split("-")]
            ph = " ".join(bits) if all(bits) else None
        if not ph:
            missing.add(w)
            ph = ""
        out.append(ph)
        if w in ("the", "to") and i + 1 < len(parts):
            n = parts[i + 1].lower()
            nx = (known(n, lex) or "x").lstrip("ˈˌ")
            if nx[0] in VOWELS and nx[:1] != "j":
                out[-1] = "ði" if w == "the" else "tʊ"
    return " ".join(out)


if __name__ == "__main__":
    lines, words, target = sys.argv[1:4]
    lex, made = lexicon(words), []
    for clip, text in json.load(open(lines, encoding="utf-8")):
        missing = set()
        spoken = say(text, lex, missing)
        if missing:
            print(f"No sound known for {', '.join(sorted(missing))} in: {text}", file=sys.stderr)
        else:
            made.append({"id": clip, "say": spoken})
    json.dump(made, open(target, "w", encoding="utf-8"), ensure_ascii=False)
    print(len(made), "lines to read")
