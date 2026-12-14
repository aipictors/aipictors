/**
 * 初期名（ランダムな英単語）に使う単語。手で選んだ無難な語だけ。
 * aipictors（フロント）と aipictors-system で同じ内容を置く（各テストで同じハッシュを確かめる）。
 * 足すときは単独でも組み合わせでも変な意味にならない語だけにする。
 */
export const RANDOM_NAME_ADJECTIVES = [
  "Amber", "Azure", "Bright", "Brave", "Breezy", "Calm", "Clever", "Cloudy",
  "Coral", "Cozy", "Crimson", "Crisp", "Curious", "Dreamy", "Eager", "Fancy",
  "Fluffy", "Foggy", "Friendly", "Frosty", "Gentle", "Glad", "Golden", "Green",
  "Happy", "Hazy", "Humble", "Icy", "Ivory", "Jade", "Jolly",
  "Kind", "Lilac", "Lively", "Lucky", "Lunar", "Mellow", "Merry", "Mighty",
  "Misty", "Neat", "Nimble", "Noble", "Orange", "Peppy", "Pink", "Plucky",
  "Polite", "Proud", "Quiet", "Rosy", "Rustic", "Scarlet", "Shiny", "Silent",
  "Silver", "Sleepy", "Smooth", "Snowy", "Soft", "Solar", "Sparkly",
  "Starry", "Steady", "Sunny", "Sweet", "Swift", "Teal", "Tidy", "Tiny",
  "Twinkly", "Velvet", "Violet", "Vivid", "Wild", "Windy", "Witty", "Yellow",
] as const

export const RANDOM_NAME_NOUNS = [
  "Alpaca", "Almond", "Apricot", "Aspen", "Aurora", "Autumn", "Badger", "Bamboo",
  "Berry", "Biscuit", "Birch", "Breeze", "Brook", "Canyon", "Candy", "Cedar",
  "Cinnamon", "Clover", "Cocoa", "Comet", "Cookie", "Cosmos", "Crane", "Cricket",
  "Crystal", "Cupcake", "Daisy", "Deer", "Dew", "Dolphin", "Donut", "Dragonfly",
  "Eclipse", "Falcon", "Fawn", "Fern", "Finch", "Firefly", "Forest", "Fox",
  "Frost", "Galaxy", "Garden", "Harbor", "Hedgehog", "Honey", "Island", "Jelly",
  "Koala", "Ladybug", "Lake", "Lark", "Lemon", "Llama", "Mango", "Maple",
  "Meadow", "Meteor", "Mint", "Mist", "Moon", "Moss", "Moth", "Nebula",
  "Nova", "Nutmeg", "Ocean", "Orbit", "Orchid", "Otter", "Owl", "Pancake",
  "Panda", "Peach", "Pebble", "Pine", "Planet", "Plum", "Pony", "Poppy",
  "Pudding", "Puppy", "Rabbit", "Rain", "River", "Robin", "Sakura", "Snow",
  "Sparrow", "Spring", "Squirrel", "Star", "Stardust", "Summer", "Sunrise", "Sunset",
  "Swan", "Toast", "Tortoise", "Tulip", "Turtle", "Valley", "Vanilla", "Waffle",
  "Whale", "Willow", "Winter",
] as const
