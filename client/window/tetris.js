// https://stackoverflow.com/questions/521295/seeding-the-random-number-generator-in-javascript
function random(a) {
    return function() {
        let t = a += 0x6D2B79F5
        t = Math.imul(t ^ t >>> 15, t | 1)
        t ^= t + Math.imul(t ^ t >>> 7, t | 61)
        return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
}

function shuffle(array, random) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))

        const temp = array[i]
        array[i] = array[j]
        array[j] = temp
    }
}

const JLSTZ_KICKS = {
    "0>1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "1>0": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    "1>2": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    "2>1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "2>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    "3>2": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "3>0": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "0>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
}

const I_KICKS = {
    "0>1": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    "1>0": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    "1>2": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
    "2>1": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    "2>3": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    "3>2": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    "3>0": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    "0>3": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
}


class Cell {
    #BLOCKS = {
        "Empty": {
            "color": "black",
        },
        "Ghost": {
            "color": "#bababa80",
        },
        "Garbage": {
            "color": "#808080",
        },
        "I": {
            "color": "#31C7EF",
        },
        "O": {
            "color": "#F7D308",
        },
        "T": {
            "color": "#AD4D9C",
        },
        "S": {
            "color": "#42B642",
        },
        "Z": {
            "color": "#EF2029",
        },
        "J": {
            "color": "#5A65AD",
        },
        "L": {
            "color": "#EF7921",
        }
    }

    constructor(block) {
        this.changeColor(block)
    }

    get cellColor() {
        return this.#BLOCKS[this.block].color
    }

    changeColor(block) {
        if (block !== undefined && !(block in this.#BLOCKS)) {
            throw new TypeError("Invalid block name")
        }

        this.block = block || "Empty"
    }
}

class Piece {
    static PIECES = {
        "I": {
            "positions": [
                [
                    [0, 0, 0, 0],
                    [1, 1, 1, 1],
                    [0, 0, 0, 0],
                    [0, 0, 0, 0]
                ],
                [
                    [0, 0, 1, 0],
                    [0, 0, 1, 0],
                    [0, 0, 1, 0],
                    [0, 0, 1, 0]
                ],
                [
                    [0, 0, 0, 0],
                    [0, 0, 0, 0],
                    [1, 1, 1, 1],
                    [0, 0, 0, 0]
                ],
                [
                    [0, 1, 0, 0],
                    [0, 1, 0, 0],
                    [0, 1, 0, 0],
                    [0, 1, 0, 0]
                ]
            ],
        },
        "J": {
            "positions": [
                [
                    [1, 0, 0],
                    [1, 1, 1],
                    [0, 0, 0]
                ],
                [
                    [0, 1, 1],
                    [0, 1, 0],
                    [0, 1, 0]
                ],
                [
                    [0, 0, 0],
                    [1, 1, 1],
                    [0, 0, 1]
                ],
                [
                    [0, 1, 0],
                    [0, 1, 0],
                    [1, 1, 0]
                ]
            ]
        },
        "L": {
            "positions": [
                [
                    [0, 0, 1],
                    [1, 1, 1],
                    [0, 0, 0]
                ],
                [
                    [0, 1, 0],
                    [0, 1, 0],
                    [0, 1, 1]
                ],
                [
                    [0, 0, 0],
                    [1, 1, 1],
                    [1, 0, 0]
                ],
                [
                    [1, 1, 0],
                    [0, 1, 0],
                    [0, 1, 0]
                ]
            ]
        },
        "O": {
            "positions": [
                [
                    [0, 1, 1, 0],
                    [0, 1, 1, 0]
                ]
            ]
        },
        "S": {
            "positions": [
                [
                    [0, 1, 1],
                    [1, 1, 0],
                    [0, 0, 0]
                ],
                [
                    [0, 1, 0],
                    [0, 1, 1],
                    [0, 0, 1]
                ],
                [
                    [0, 0, 0],
                    [0, 1, 1],
                    [1, 1, 0]
                ],
                [
                    [1, 0, 0],
                    [1, 1, 0],
                    [0, 1, 0]
                ]
            ]
        },
        "T": {
            "positions": [
                [
                    [0, 1, 0],
                    [1, 1, 1],
                    [0, 0, 0]
                ],
                [
                    [0, 1, 0],
                    [0, 1, 1],
                    [0, 1, 0]
                ],
                [
                    [0, 0, 0],
                    [1, 1, 1],
                    [0, 1, 0]
                ],
                [
                    [0, 1, 0],
                    [1, 1, 0],
                    [0, 1, 0]
                ]
            ]
        },
        "Z": {
            "positions": [
                [
                    [1, 1, 0],
                    [0, 1, 1],
                    [0, 0, 0]
                ],
                [
                    [0, 0, 1],
                    [0, 1, 1],
                    [0, 1, 0]
                ],
                [
                    [0, 0, 0],
                    [1, 1, 0],
                    [0, 1, 1]
                ],
                [
                    [0, 1, 0],
                    [1, 1, 0],
                    [1, 0, 0]
                ]
            ]
        }
    }

    constructor(piece) {
        if (!(piece in Piece.PIECES)) {
            throw new TypeError("Invalid piece name")
        }

        this.piece = piece
    }

    get piecePositions() {
        return Piece.PIECES[this.piece].positions
    }

    static piecesNames() {
        return Object.keys(Piece.PIECES)
    }
}

class Board {
    static ROW_SIZE = 20
    static COLUMN_SIZE = 12

    playfield = undefined
    table = undefined

    constructor(table) {
        this.playfield = []
        this.table = table

        for (let i = 0; i < Board.ROW_SIZE; i++) {
            let row = []

            for (let j = 0; j < Board.COLUMN_SIZE; j++) {
                row.push(new Cell())
            }

            this.playfield.push(row)
        }
    }

    drawTable() {
        while (this.table.firstChild) {
            this.table.removeChild(this.table.lastChild)
        }

        for (const row of this.playfield) {
            let row_element = document.createElement("div")
            row_element.className = "row"

            for (const cell of row) {
                let cell_element = document.createElement("div")
                cell_element.className = "cell"
                cell_element.style = "--color: " + cell.cellColor

                row_element.appendChild(cell_element)
            }

            this.table.appendChild(row_element)
        }
    }

    deserializeBoard(board) {
        for (const row in board) {
            for (const cell in board[row]) {
                this.playfield[row][cell] = new Cell(board[row][cell])
            }
        }
    }

    serializeBoard() {
        let serialized_table = []
        for (const row of this.playfield) {
            let serialized_row = []
            for (const cell of row) {
                serialized_row.push(cell.block)
            }
            serialized_table.push(serialized_row)
        }

        return serialized_table
    }
}

class TetrisHUD {
    #startTime = 0
    #interval = null

    #timeElement
    #scoreElement
    #levelElement

    #nextElements = []

    #heldPieceElement

    constructor(selector) {
        this.#timeElement = document.querySelector(selector + " #time")
        this.#scoreElement = document.querySelector(selector + " #score")
        this.#levelElement = document.querySelector(selector + " #level")
        this.#heldPieceElement = document.querySelector(selector + " #held-piece")

        for (let i = 0; i < 4; i++) {
            this.#nextElements.push(
                document.querySelector(`${selector} #next-${i}`)
            )
        }
    }
    
    setLevel(level) {
        this.#levelElement.textContent = level
    }

    start() {
        this.reset()

        this.#startTime = performance.now()

        this.#interval = setInterval(() => {
            this.#updateTime()
        }, 10)
    }

    stop() {
        clearInterval(this.#interval)
        this.#interval = null
    }

    reset() {
        this.stop()

        this.#startTime = 0

        this.#timeElement.textContent = "00:00.000"
        this.#scoreElement.textContent = "0"
        this.#levelElement.textContent = "1"

        this.#heldPieceElement.replaceChildren()
    }

    #updateTime() {
        const elapsed = performance.now() - this.#startTime

        const minutes = Math.floor(elapsed / 60000)
        const seconds = Math.floor((elapsed % 60000) / 1000)
        const milliseconds = Math.floor(elapsed % 1000)

        this.#timeElement.textContent =
            `${String(minutes).padStart(2, "0")}:` +
            `${String(seconds).padStart(2, "0")}.` +
            `${String(milliseconds).padStart(3, "0")}`
    }

    setScore(score) {
        this.#scoreElement.textContent = score
    }

    setHeldPiece(piece) {
        const element = this.#heldPieceElement

        element.replaceChildren()
        
        if (piece === undefined) return
        
        const positions = piece.piecePositions[0]
        
        element.style.gridTemplateColumns =
            `repeat(${positions[0].length}, 14px)`
        
        for (const row of positions) {
            for (const cell of row) {
                const cellElement = document.createElement("div")
                cellElement.className = "preview-cell"
            
                if (cell === 1) {
                    cellElement.style.backgroundColor =
                        new Cell(piece.piece).cellColor
                }
            
                element.appendChild(cellElement)
            }
        }
    }

    setNextPieces(pieces) {
        for (const index in this.#nextElements) {
            const element = this.#nextElements[index]
            const piece = pieces[index]

            element.replaceChildren()

            const positions = piece.piecePositions[0]

            element.style.gridTemplateColumns = `repeat(${positions[0].length}, 14px)`

            for (const row of positions) {
                for (const cell of row) {
                    const cellElement = document.createElement("div")
                    cellElement.className = "preview-cell"

                    if (cell === 1) {
                        cellElement.style.backgroundColor = new Cell(piece.piece).cellColor
                    }

                    element.appendChild(cellElement)
                }
            }
        }
    }
}

class Tetris extends Board {
    static ROW_SPAWN_INDEX = 0
    static COLUMN_SPAWN_INDEX = 4
    static PIECE_PREVIEW_SIZE = 5
    static RENDER_TIME = Math.round(1/60 * 1000)
    static LINES_PER_LEVEL = 1
    static INITIAL_DROP_DELTA = 700

    #interval_id = undefined
    #active_piece = undefined
    #piece_bag = []
    #random_pieces = undefined
    #random_holes = undefined
    #drop_timer = undefined
    #drop_delta = 700
    #hud = undefined
    #score = 0
    #last_placement_cleared_line = false
    #next_pieces = []
    #last_piece_name = undefined
    #game_over = false
    #held_piece = undefined
    #can_hold = true
    #level = 1
    #total_lines = 0
    #web_socket = undefined


    constructor(table, selector, seed, seed_holes, web_socket) {
        super(table)

        this.#web_socket = web_socket
        this.#hud = new TetrisHUD(selector)
        this.#hud.start()

        this.#random_pieces = random(seed)
        this.#random_holes = random(seed_holes)
        this.#newPiece()
        this.#drop_timer = performance.now()

        document.addEventListener("keydown", (event) => {
            //console.log(event)

            if (event.code === "KeyZ") {
                this.rotateRight()
            } else if (event.code === "ArrowUp") {
                this.rotateLeft()
            } else if (event.code === "ArrowLeft") {
                this.moveLeft()
            } else if (event.code === "ArrowRight") {
                this.moveRight()
            } else if (event.code === "ArrowDown") {
                this.moveDown()
            } else if (event.code === "Space") {
                this.hardDrop()
            } else if (event.code === "KeyC") {
                this.holdPiece()
            }
        })

        this.#interval_id = setInterval(this.#renderLoop.bind(this), Tetris.RENDER_TIME)
    }

    #drawGhost() {
        const top_left_position_copy = this.#active_piece.top_left_position.slice()
        this.#deletePiece()

        this.#active_piece.top_left_position[0] += 1

        while (this.#tryPlacePiece(true)) {
            this.#deletePiece()
            this.#active_piece.top_left_position[0] += 1
        }
        this.#deletePiece()

        this.#active_piece.top_left_position[0] -= 1
        this.#tryPlacePiece(true)

        this.#active_piece.ghost_top_left_position = this.#active_piece.top_left_position
        this.#active_piece.top_left_position = top_left_position_copy
        this.#tryPlacePiece()
    }

    #renderLoop() {
        if (this.#game_over) return

        if (performance.now() >= this.#drop_timer + this.#drop_delta) {
            this.moveDown()
        }

        this.#drawGhost()
        this.drawTable()
    }

    #newPiece() {
        if (this.#game_over) {
            return
        }

        this.#fillNextPieces()

        const next_piece = this.#next_pieces.shift()

        this.#active_piece = {
            "piece": next_piece,
            "top_left_position": [Tetris.ROW_SPAWN_INDEX, Tetris.COLUMN_SPAWN_INDEX],
            "rotation_index": 0,
            "current_positions": [],
        }

        // Refill the preview after taking the next piece.
        this.#fillNextPieces()

        this.#hud.setNextPieces(this.#next_pieces)

        if (!this.#placePiece()) {
            this.endGame()
        }
    }

    garbageLine(lines) {
        const hole = Math.floor(this.#random_holes() * Board.COLUMN_SIZE)

        for (let i = 0; i < lines; i++) {
            if (this.#game_over) return

            // Remove the active piece before moving the board.
            this.#deletePiece()

            // Check whether shifting the board will push blocks off the top.
            const topped_out = this.playfield[0].some(
                cell => cell.block !== "Empty"
            )

            if (topped_out) {
                this.endGame()
                break
            }

            // Move every row up by one.
            this.playfield.shift()

            // Create the garbage row.
            const garbage_row = []

            for (let col = 0; col < Board.COLUMN_SIZE; col++) {
                if (col === hole) {
                    garbage_row.push(new Cell())
                } else {
                    garbage_row.push(new Cell("Garbage"))
                }
            }

            // Add the garbage row at the bottom.
            this.playfield.push(garbage_row)

            this.#active_piece.top_left_position[0] = Math.max(0, this.#active_piece.top_left_position[0] - 1)

            // Put the active piece back.
            if (!this.#placePiece()) {
                this.endGame()
                 break
            }
        }

        this.#web_socket.send(JSON.stringify({
            move: "garbageLine",
            lines,
            board: this.#drawGhost() || this.serializeBoard()
        }))
    }

    destroy() {
        this.#hud.stop()
        // note doesnt work like this
        // needs to be removed with removeEventListener with the function used
        document.addEventListener("keydown", undefined)

        clearInterval(this.#interval_id)
    }

    #tryPlacePiece(is_ghost) {
        is_ghost ||= false

        const position = this.#active_piece.piece.piecePositions[this.#active_piece.rotation_index]
        let top_left_position = this.#active_piece.top_left_position

        for (let i = 0; i < position.length; i++) {
            for (let j = 0; j < position[0].length; j++) {
                if (position[i][j] === 1) {
                    let copy = [i + top_left_position[0], j + top_left_position[1]]

                    if (copy[0] < 0 || copy[0] >= this.playfield.length) {
                        return false
                    }
                    if (copy[1] < 0 || copy[1] >= this.playfield[0].length) {
                        return false
                    }

                    if (this.playfield[copy[0]][copy[1]].block !== "Empty" && this.playfield[copy[0]][copy[1]].block !== "Ghost") {
                        return false
                    }

                    copy.push(this.playfield[copy[0]][copy[1]].block)
                    this.#active_piece.current_positions.push(copy)

                    this.playfield[copy[0]][copy[1]].changeColor(is_ghost ? "Ghost" : this.#active_piece.piece.piece)
                }
            }
        }

        return true
    }

    #fillNextPieces() {
        while (this.#next_pieces.length < Tetris.PIECE_PREVIEW_SIZE) {
            const pieces = Piece.piecesNames()
                                .map(piece => new Piece(piece))
                                .filter(piece => piece.piece !== this.#next_pieces[this.#next_pieces.length -1]?.piece)

            this.#next_pieces.push(pieces[Math.floor(this.#random_pieces() * pieces.length)])
        }
    }

    holdPiece() {
        if (this.#game_over || !this.#can_hold) return

        this.#deletePiece()

        const current_piece = this.#active_piece.piece

        if (this.#held_piece === undefined) {
            this.#held_piece = current_piece
            this.#newPiece()
        } else {
            const held_piece = this.#held_piece
            this.#held_piece = current_piece

            this.#active_piece = {
                "piece": held_piece,
                "top_left_position": [Tetris.ROW_SPAWN_INDEX, Tetris.COLUMN_SPAWN_INDEX],
                "rotation_index": 0,
                "current_positions": [],
            }

            if (!this.#placePiece()) {
                this.endGame()
            }
        }

        this.#can_hold = false
        this.#hud.setHeldPiece(this.#held_piece)

        this.#web_socket.send(JSON.stringify({
            move: "holdPiece",
            board: this.#drawGhost() || this.serializeBoard()
        }))
    }

    
    #placePiece(is_rotation = false, from_rotation = undefined) {
        const piece = this.#active_piece.piece

        if (is_rotation) {
            const to_rotation = this.#active_piece.rotation_index
            const key = `${from_rotation}>${to_rotation}`

            let kicks

            if (piece.piece === "I") {
                kicks = I_KICKS[key]
            } else if (piece.piece === "O") {
                kicks = [[0, 0]]
            } else {
                kicks = JLSTZ_KICKS[key]
            }

            for (const [x, y] of kicks) {
                this.#active_piece.top_left_position[0] -= y
                this.#active_piece.top_left_position[1] += x

                if (this.#tryPlacePiece()) {
                    return true
                }

                // Restore position before trying the next kick.
                this.#active_piece.top_left_position[0] += y
                this.#active_piece.top_left_position[1] -= x
            }

            // All kicks failed: restore the original rotation.
            this.#active_piece.rotation_index = from_rotation

            this.#tryPlacePiece()

            return false
        }

        if (!this.#tryPlacePiece()) {
            this.#deletePiece()
            return false
        }

        return true
    }


    #deletePiece() {
        for (const block of this.#active_piece.current_positions) {
            this.playfield[block[0]][block[1]].changeColor(block[2] !== "Ghost" ? block[2] : "Empty")
        }

        this.#active_piece.current_positions = []
    }

    
    rotateLeft() {
        if (this.#game_over) return

        this.#deletePiece()

        const piece_positions_length =
            this.#active_piece.piece.piecePositions.length

        const old_rotation = this.#active_piece.rotation_index

        this.#active_piece.rotation_index =
            (old_rotation - 1 + piece_positions_length) %
            piece_positions_length

        this.#placePiece(true, old_rotation)

        this.#web_socket.send(JSON.stringify({
            move: "rotateLeft",
            board: this.#drawGhost() || this.serializeBoard()
        }))
    }



    rotateRight() {
        if (this.#game_over) return
        
        this.#deletePiece()

        const piece_positions_length =
            this.#active_piece.piece.piecePositions.length

        const old_rotation = this.#active_piece.rotation_index

        this.#active_piece.rotation_index =
            (old_rotation + 1) % piece_positions_length

        this.#placePiece(true, old_rotation)

        this.#web_socket.send(JSON.stringify({
            move: "rotateRight",
            board: this.#drawGhost() || this.serializeBoard()
        }))
    }


    moveLeft() {
        if (this.#game_over) return

        this.#deletePiece(this.#active_piece.current_positions)

        const temp = this.#active_piece.top_left_position[1]
        this.#active_piece.top_left_position[1] -= 1

        if (!this.#placePiece()) {
            this.#active_piece.top_left_position[1] = temp
            this.#placePiece()
        }

        this.#web_socket.send(JSON.stringify({
            move: "moveLeft",
            board: this.#drawGhost() || this.serializeBoard()
        }))
    }

    moveRight() {
        if (this.#game_over) return

        this.#deletePiece(this.#active_piece.current_positions)

        const temp = this.#active_piece.top_left_position[1]
        this.#active_piece.top_left_position[1] += 1

        if (!this.#placePiece()) {
            this.#active_piece.top_left_position[1] = temp
            this.#placePiece()
        }

        this.#web_socket.send(JSON.stringify({
            move: "moveRight",
            board: this.#drawGhost() || this.serializeBoard()
        }))
    }

    moveDown() {
        if (this.#game_over) return

        this.#drop_timer = performance.now()

        this.#deletePiece(this.#active_piece.current_positions)

        const temp = this.#active_piece.top_left_position[0]
        this.#active_piece.top_left_position[0] += 1

        if (!this.#placePiece()) {
            this.#active_piece.top_left_position[0] = temp
            this.#placePiece()
            this.#checkIfLinesDone()

            this.#can_hold = true
            this.#newPiece()
        }

        this.#web_socket.send(JSON.stringify({
            move: "moveDown",
            board: this.#drawGhost() || this.serializeBoard()
        }))
    }

    hardDrop() {
        if (this.#game_over) return

        this.#deletePiece()

        this.#active_piece.top_left_position = this.#active_piece.ghost_top_left_position
        this.#placePiece()
        this.#checkIfLinesDone()

        this.#can_hold = true
        this.#newPiece()

        this.#web_socket.send(JSON.stringify({
            move: "hardDrop",
            board: this.#drawGhost() || this.serializeBoard()
        }))
    }

    #checkIfLinesDone() {
        let rows_filled = []

        for (let row in this.playfield) {
            let filled_row = true

            for (const block of this.playfield[row]) {
                if (block.block === "Empty" || block.block === "Ghost") {
                    filled_row = false
                    break
                }
            }

            if (filled_row) {
                rows_filled.push(row)
            }
        }

        this.#updateLevel(rows_filled.length)

        for (const row_index of rows_filled) {
            this.playfield.splice(row_index, 1)

            let empty_row = []

            for (let i = 0; i < Board.COLUMN_SIZE; i++) {
                empty_row.push(new Cell())
            }

            this.playfield.unshift(empty_row)
        }

        const scoring_table = [0, 100, 300, 500, 800]
        let points = scoring_table[rows_filled.length] ?? 0
        
        //esta a multiplicar por 2 agora mas dps logo se vê
        if (rows_filled.length > 0 && this.#last_placement_cleared_line) {
            points *= 2
        }

        this.#score += points
        this.#hud.setScore(this.#score)

        this.#last_placement_cleared_line = rows_filled.length > 0
    }

    #updateLevel(lines_cleared) {
        this.#total_lines += lines_cleared

        const new_level =
            Math.floor(this.#total_lines / Tetris.LINES_PER_LEVEL) + 1

        if (new_level > this.#level) {
            this.#level = new_level
            this.#hud.setLevel(this.#level)

            this.#drop_delta = Math.max(
                Tetris.RENDER_TIME * 4,
                Tetris.INITIAL_DROP_DELTA - (this.#level - 1) * 70
            )

            console.log(`Level ${this.#level}`)
        }
    }

    endGame() {
        this.#game_over = true

        this.#hud.stop()

        clearInterval(this.#interval_id)
    }

    reset() {
        this.#held_piece = undefined
        this.#can_hold = true
        this.#hud.reset()
    }
}

//let tetris = undefined

function tetris_load() {
    tetris = new Tetris(document.querySelector(".playfield"), 123)

    const back_button = document.querySelector(".tetris #go-back")

    back_button.onclick = () => {
        page.showPage("main_menu")
    }

    document.querySelector("#garbage-button").onclick = () => {
        tetris.addGarbageLine()
    }

}

function tetris_unload() {
    tetris.destroy()
}
