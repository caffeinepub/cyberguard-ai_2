import List "mo:core/List";
import Array "mo:core/Array";
import Text "mo:core/Text";
import Char "mo:core/Char";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Time "mo:core/Time";
import Runtime "mo:core/Runtime";




actor {
  type ThreatLevel = { #Safe; #MediumRisk; #HighRisk };
  type StrengthLevel = { #Weak; #Moderate; #Strong; #VeryStrong };
  type ScanRecord = {
    id : Nat;
    scanType : Text;
    inputSummary : Text;
    resultSummary : Text;
    timestamp : Int;
  };

  var nextId = 1;
  var totalScans = 0;
  var safeCount = 0;
  var mediumRiskCount = 0;
  var highRiskCount = 0;
  let scanHistory = List.empty<ScanRecord>();

  public shared ({ caller }) func analyzeUrl(url : Text) : async {
    threatLevel : ThreatLevel;
    score : Nat;
    flags : [Text];
    explanation : Text;
  } {
    var score = 0;
    let flags = List.empty<Text>();

    if (not url.contains(#text "https://")) {
      score += 15;
      flags.add("Missing HTTPS protocol");
    };

    if (url.size() > 75) {
      score += 10;
      flags.add("URL is unusually long");
    };

    let suspiciousKeywords = ["login", "verify", "secure", "account", "update", "banking", "paypal", "confirm", "password"];
    for (keyword in suspiciousKeywords.values()) {
      if (url.contains(#text keyword)) {
        score += 10;
        flags.add("Contains suspicious keyword: " # keyword);
      };
    };

    if (url.contains(#char '@')) {
      score += 10;
      flags.add("Contains '@' symbol");
    };

    let dotCount = url.toArray().filter(func(c) { c == '.' }).size();
    let dashCount = url.toArray().filter(func(c) { c == '-' }).size();
    if (dotCount > 3) {
      score += 10;
      flags.add("Contains excessive dots");
    };
    if (dashCount > 5) {
      score += 10;
      flags.add("Contains excessive dashes");
    };

    let shorteners = ["bit.ly", "tinyurl", "goo.gl", "ow.ly"];
    for (shortener in shorteners.values()) {
      if (url.contains(#text shortener)) {
        score += 10;
        flags.add("Uses URL shortening service: " # shortener);
      };
    };

    if (score > 100) { score := 100 };

    let threatLevel = if (score <= 30) {
      #Safe;
    } else if (score <= 60) {
      #MediumRisk;
    } else { #HighRisk };

    let scanRecord : ScanRecord = {
      id = nextId;
      scanType = "URL";
      inputSummary = url;
      resultSummary = threatLevelToText(threatLevel);
      timestamp = Time.now();
    };

    manageHistory(scanRecord);
    updateStats(threatLevel);

    nextId += 1;
    {
      threatLevel;
      score;
      flags = flags.toArray();
      explanation = threatLevelToText(threatLevel);
    };
  };

  public shared ({ caller }) func analyzeEmail(content : Text) : async {
    threatLevel : ThreatLevel;
    score : Nat;
    indicators : [Text];
    explanation : Text;
  } {
    let lowerContent = content.toLower();
    var score = 0;
    let indicators = List.empty<Text>();

    let suspiciousDomains = ["paypal-", "amazon-", "bank-", "secure-", ".xyz", ".tk", ".ml"];
    for (domain in suspiciousDomains.values()) {
      if (lowerContent.contains(#text domain)) {
        score += 12;
        indicators.add("Suspicious domain: " # domain);
      };
    };

    let urgentPhrases = ["urgent", "suspended", "expires", "unusual activity", "unauthorized"];
    for (phrase in urgentPhrases.values()) {
      if (lowerContent.contains(#text phrase)) {
        score += 8;
        indicators.add("Urgency indicator: " # phrase);
      };
    };

    let credentialPhrases = ["credit card", "social security", "bank account", "your password", "verify your account"];
    for (phrase in credentialPhrases.values()) {
      if (lowerContent.contains(#text phrase)) {
        score += 15;
        indicators.add("Credential request: " # phrase);
      };
    };

    if (lowerContent.contains(#text "http://")) {
      score += 10;
      indicators.add("Non-HTTPS link included");
    };

    let urlShorteners = ["bit.ly", "tinyurl.com", "goo.gl"];
    for (shortener in urlShorteners.values()) {
      if (lowerContent.contains(#text shortener)) {
        score += 10;
        indicators.add("URL shortener used: " # shortener);
      };
    };

    let threatPhrases = ["will be suspended", "permanently closed", "legal action", "failure to verify"];
    for (phrase in threatPhrases.values()) {
      if (lowerContent.contains(#text phrase)) {
        score += 12;
        indicators.add("Threat language used: " # phrase);
      };
    };

    let requestPhrases = ["provide your", "enter your", "click here to verify", "click the link below"];
    for (phrase in requestPhrases.values()) {
      if (lowerContent.contains(#text phrase)) {
        score += 8;
        indicators.add("Action request: " # phrase);
      };
    };

    if (score > 100) { score := 100 };

    let threatLevel = if (score <= 30) {
      #Safe;
    } else if (score <= 60) {
      #MediumRisk;
    } else { #HighRisk };

    // Convert Text to array, then slice, then back to Text for inputSummary.
    let contentArray = content.toArray();
    let endIndex = Nat.min(60, contentArray.size());
    let slicedArray = contentArray.sliceToArray(0, endIndex);
    let inputSummary = Text.fromArray(slicedArray);

    let scanRecord : ScanRecord = {
      id = nextId;
      scanType = "Email";
      inputSummary;
      resultSummary = threatLevelToText(threatLevel);
      timestamp = Time.now();
    };

    manageHistory(scanRecord);
    updateStats(threatLevel);

    nextId += 1;
    {
      threatLevel;
      score;
      indicators = indicators.toArray();
      explanation = threatLevelToText(threatLevel) # " (" # indicators.size().toText() # " indicators found)";
    };
  };

  public shared ({ caller }) func analyzePassword(password : Text) : async {
    strengthLevel : StrengthLevel;
    score : Nat;
    tips : [Text];
  } {
    var score = 0;

    if (password.size() >= 8) { score += 10 };
    if (password.size() >= 12) { score += 15 };
    if (password.size() >= 16) { score += 10 };

    if (password.toArray().find(func(c) { c >= 'A' and c <= 'Z' }) != null) {
      score += 15;
    };

    if (password.toArray().find(func(c) { c >= 'a' and c <= 'z' }) != null) {
      score += 10;
    };

    if (password.toArray().find(func(c) { c >= '0' and c <= '9' }) != null) {
      score += 15;
    };

    if (password.toArray().find(func(c) { c >= '!' and c <= '/' or c >= ':' and c <= '@' or c >= '[' and c <= '`' or c >= '{' and c <= '~' }) != null) {
      score += 20;
    };

    if (password.size() < 6) { score := Nat.min(score, 20) };

    if (score > 100) { score := 100 };

    let strengthLevel = if (score <= 30) {
      #Weak;
    } else if (score <= 60) {
      #Moderate;
    } else if (score <= 85) {
      #Strong;
    } else { #VeryStrong };

    let tips = buildPasswordTips(strengthLevel, password);

    let scanRecord : ScanRecord = {
      id = nextId;
      scanType = "Password";
      inputSummary = "***" # password.size().toText() # " chars***";
      resultSummary = strengthLevelToText(strengthLevel);
      timestamp = Time.now();
    };

    manageHistory(scanRecord);
    updateStats(passwordStrengthToThreat(strengthLevel));

    nextId += 1;
    {
      strengthLevel;
      score;
      tips;
    };
  };

  public query ({ caller }) func getScanHistory() : async [ScanRecord] {
    scanHistory.toArray();
  };

  public query ({ caller }) func getDashboardStats() : async {
    totalScans : Nat;
    safeCount : Nat;
    mediumRiskCount : Nat;
    highRiskCount : Nat;
  } {
    {
      totalScans;
      safeCount;
      mediumRiskCount;
      highRiskCount;
    };
  };

  func manageHistory(record : ScanRecord) {
    if (scanHistory.size() >= 50) {
      ignore scanHistory.removeLast();
    };
    scanHistory.add(record);
  };

  func updateStats(level : ThreatLevel) {
    totalScans += 1;
    switch (level) {
      case (#Safe) { safeCount += 1 };
      case (#MediumRisk) { mediumRiskCount += 1 };
      case (#HighRisk) { highRiskCount += 1 };
    };
  };

  func threatLevelToText(level : ThreatLevel) : Text {
    switch (level) {
      case (#Safe) { "Safe" };
      case (#MediumRisk) { "Medium Risk" };
      case (#HighRisk) { "High Risk" };
    };
  };

  func strengthLevelToText(level : StrengthLevel) : Text {
    switch (level) {
      case (#Weak) { "Weak" };
      case (#Moderate) { "Moderate" };
      case (#Strong) { "Strong" };
      case (#VeryStrong) { "Very Strong" };
    };
  };

  func passwordStrengthToThreat(strength : StrengthLevel) : ThreatLevel {
    switch (strength) {
      case (#Weak) { #HighRisk };
      case (#Moderate) { #MediumRisk };
      case (#Strong) { #Safe };
      case (#VeryStrong) { #Safe };
    };
  };

  func buildPasswordTips(strength : StrengthLevel, password : Text) : [Text] {
    let tips = List.empty<Text>();

    let tip : (Bool, Text) -> () = func(condition, tipText) {
      if (condition) { tips.add(tipText) };
    };

    switch (strength) {
      case (#VeryStrong) {
        tip(password.size() >= 16, "Excellent length (16+ chars)");
        tip(password.toArray().find(func(c) { c >= 'A' and c <= 'Z' }) != null, "Good use of uppercase");
        tip(password.toArray().find(func(c) { c >= 'a' and c <= 'z' }) != null, "Good use of lowercase");
        tip(password.toArray().find(func(c) { c >= '0' and c <= '9' }) != null, "Good use of digits");
        tip(
          password.toArray().find(
            func(c) { c >= '!' and c <= '/' or c >= ':' and c <= '@' or c >= '[' and c <= '`' or c >= '{' and c <= '~' }
          ) != null,
          "Good use of special characters",
        );
      };
      case (_) {
        tip(password.size() < 16, "Use at least 16 characters for best security");
        tip(
          password.toArray().find(
            func(c) { c >= 'A' and c <= 'Z' }
          ) == null,
          "Add uppercase letters for complexity",
        );
        tip(
          password.toArray().find(
            func(c) { c >= 'a' and c <= 'z' }
          ) == null,
          "Add lowercase letters for complexity",
        );
        tip(
          password.toArray().find(
            func(c) { c >= '0' and c <= '9' }
          ) == null,
          "Include digits for added security",
        );
        tip(
          password.toArray().find(
            func(c) { c >= '!' and c <= '/' or c >= ':' and c <= '@' or c >= '[' and c <= '`' or c >= '{' and c <= '~' }
          ) == null,
          "Include special characters for added strength",
        );
      };
    };

    tips.toArray();
  };
};
