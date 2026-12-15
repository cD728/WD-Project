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
};

const I_KICKS = {
    "0>1": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    "1>0": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    "1>2": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
    "2>1": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    "2>3": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    "3>2": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    "3>0": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    "0>3": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};


class Cell {
    #BLOCKS = {
        "Empty": {
            "color": "lightgray",
        },
        "Ghost": {
            "color": "gray",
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
}

class Tetris extends Board {
    static ROW_SPAWN_INDEX = 0
    static COLUMN_SPAWN_INDEX = 4
    static PIECE_PREVIEW_SIZE = 5
    static RENDER_TIME = Math.round(1/60 * 1000)

    #interval_id = undefined
    #active_piece = undefined
    #piece_bag = []
    #random = undefined
    #drop_timer = undefined
    #drop_delta = 700

    constructor(table, seed) {
        super(table)

        this.#random = random(seed)
        this.#newPiece()
        this.#drop_timer = performance.now()

        document.addEventListener("keydown", (event) => {
            //console.log(event)

            if (event.code === "KeyZ") {
                this.rotatePieceRight()
            } else if (event.code === "ArrowUp") {
                this.rotatePieceLeft()
            } else if (event.code === "ArrowLeft") {
                this.moveLeft()
            } else if (event.code === "ArrowRight") {
                this.moveRight()
            } else if (event.code === "ArrowDown") {
                this.moveDown()
            } else if (event.code === "Space") {
                this.hardDrop()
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
        if (performance.now() >= this.#drop_timer + this.#drop_delta) {
            this.moveDown()
        }

        this.#drawGhost()
        this.drawTable()
    }

    #newPiece() {
        if (this.#piece_bag.length <= Tetris.PIECE_PREVIEW_SIZE) {
            const pieces = Piece.piecesNames().map(x => new Piece(x))

            let new_bag = []

            new_bag.push(...pieces)
            new_bag.push(...pieces)
            new_bag.push(...pieces)

            shuffle(new_bag, this.#random)
            this.#piece_bag.push(...new_bag)
        }

        this.#active_piece = {
            "piece": this.#piece_bag.shift(),
            "top_left_position": [Tetris.ROW_SPAWN_INDEX, Tetris.COLUMN_SPAWN_INDEX],
            "rotation_index": 0,
            "current_positions": [],
        }

        if (!this.#placePiece()) {
            console.log("player lost")
        }
    }

    destroy() {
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

    #placePiece(is_rotation) {
        is_rotation ||= false
        const piece = this.#active_piece.piece

        if (!this.#tryPlacePiece()) {
            if (is_rotation) {
                console.log("Wall kick")
            }

            this.#deletePiece(this.#active_piece.current_positions)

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

    rotatePieceLeft() {
        this.#deletePiece(this.#active_piece.current_positions)

        const piece_positions_length = this.#active_piece.piece.piecePositions.length

        const temp = this.#active_piece.rotation_index
        this.#active_piece.rotation_index -= 1

        if (this.#active_piece.rotation_index < 0) {
            this.#active_piece.rotation_index = piece_positions_length - 1
        }

        const key = `${temp}>${this.#active_piece.rotation_index}`;
        let kicks;

        if (this.#active_piece.piece.piece === "I") {
            kicks = I_KICKS[key];
        } else if (this.#active_piece.piece.piece === "O") {
            kicks = [[0, 0]];
        } else {
            kicks = JLSTZ_KICKS[key];
        }

        for (const [x, y] of kicks) {
            this.#active_piece.top_left_position[0] -= y;
            this.#active_piece.top_left_position[1] += x;
        
            if (this.#placePiece(true)) {
                return;
            }
        
            // This kick failed; restore the position before testing the next.
            this.#active_piece.top_left_position[0] += y;
            this.#active_piece.top_left_position[1] -= x;
        }

        this.#active_piece.rotation_index = temp;
        this.#placePiece();
    }

    rotatePieceRight() {
        this.#deletePiece(this.#active_piece.current_positions)

        const piece_positions_length = this.#active_piece.piece.piecePositions.length

        const temp = this.#active_piece.rotation_index
        this.#active_piece.rotation_index += 1

        if (this.#active_piece.rotation_index === piece_positions_length) {
            this.#active_piece.rotation_index = 0
        }

        const key = `${temp}>${this.#active_piece.rotation_index}`;
        let kicks;

        if (this.#active_piece.piece.piece === "I") {
            kicks = I_KICKS[key];
        } else if (this.#active_piece.piece.piece === "O") {
            kicks = [[0, 0]];
        } else {
            kicks = JLSTZ_KICKS[key];
        }

        for (const [x, y] of kicks) {
            this.#active_piece.top_left_position[0] -= y;
            this.#active_piece.top_left_position[1] += x;
        
            if (this.#placePiece(true)) {
                return;
            }
        
            // This kick failed; restore the position before testing the next.
            this.#active_piece.top_left_position[0] += y;
            this.#active_piece.top_left_position[1] -= x;
        }

        this.#active_piece.rotation_index = temp;
        this.#placePiece();
    }

    moveLeft() {
        this.#deletePiece(this.#active_piece.current_positions)

        const temp = this.#active_piece.top_left_position[1]
        this.#active_piece.top_left_position[1] -= 1

        if (!this.#placePiece()) {
            this.#active_piece.top_left_position[1] = temp
            this.#placePiece()
        }
    }

    moveRight() {
        this.#deletePiece(this.#active_piece.current_positions)

        const temp = this.#active_piece.top_left_position[1]
        this.#active_piece.top_left_position[1] += 1

        if (!this.#placePiece()) {
            this.#active_piece.top_left_position[1] = temp
            this.#placePiece()
        }
    }

    moveDown() {
        this.#drop_timer = performance.now()

        this.#deletePiece(this.#active_piece.current_positions)

        const temp = this.#active_piece.top_left_position[0]
        this.#active_piece.top_left_position[0] += 1

        if (!this.#placePiece()) {
            this.#active_piece.top_left_position[0] = temp
            this.#placePiece()
            this.#checkIfLinesDone()

            this.#newPiece()
        }
    }

    hardDrop() {
        this.#deletePiece()

        this.#active_piece.top_left_position = this.#active_piece.ghost_top_left_position
        this.#placePiece()
        this.#checkIfLinesDone()

        this.#newPiece()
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

        for (const row_index of rows_filled) {
            this.playfield.splice(row_index, 1)

            let empty_row = []

            for (let i = 0; i < Board.COLUMN_SIZE; i++) {
                empty_row.push(new Cell())
            }

            this.playfield.unshift(empty_row)
        }
    }
}

let tetris = undefined

function tetris_load() {
    tetris = new Tetris(document.querySelector(".playfield"), 123)
}

function tetris_unload() {
    tetris.destroy()
}
