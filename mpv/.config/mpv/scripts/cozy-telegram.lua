local path = os.getenv('HOME') .. '/Projects/mpv-cozy-telegram/mpv/main.lua'
local file = io.open(path, 'r')
if file then
    file:close()
    dofile(path)
end
