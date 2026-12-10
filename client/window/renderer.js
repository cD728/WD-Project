class Cell {
    #BLOCKS = {
        "Empty": {
            "color": "lightgray",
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
    #PIECES = {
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
                    [0, 1, 1, 0],
                    [0, 0, 0, 0]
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
                    [0, 1, 1],
                    [1, 1, 0]
                ],
                [
                    [1, 0, 0],
                    [1, 1, 0],
                    [0, 1, 0]
                ]
            ]
        }
    }

    constructor(piece) {
        if (!(piece in this.#PIECES)) {
            throw new TypeError("Invalid piece name")
        }

        this.piece = piece
    }

    get piecePositions() {
        return this.#PIECES[this.piece].positions
    }
}

class Board {
    #ROW_SIZE = 20
    #COLUMN_SIZE = 12

    playfield = undefined
    table = undefined

    constructor(table) {
        this.playfield = []
        this.table = table

        for (let i = 0; i < this.#ROW_SIZE; i++) {
            let row = []

            for (let j = 0; j < this.#COLUMN_SIZE; j++) {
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
    #positions = undefined
    #top_left_position = undefined
    #rotation_index = undefined

    constructor(table) {
        super(table)

        this.pieces = ["I", "L", "J", "O", "S", "Z", "T"]
        this.pieces_index = 0

        this.active_piece = new Piece(this.pieces[this.pieces_index++])
        this.#create_piece()
    }

    #create_piece() {
        let row_index = 0
        let column_index = 4

        this.#top_left_position = [row_index, column_index]
        this.#rotation_index = 0

        this.#place_piece()
    }

    #place_piece() {
        const position = this.active_piece.piecePositions[this.#rotation_index]
        this.#positions = []

        for (let i = 0; i < position.length; i++) {
            for (let j = 0; j < position[0].length; j++) {
                if (position[i][j] === 1) {
                    if (i + this.#top_left_position[0] < 0 || i + this.#top_left_position[0] >= this.playfield.length) {
                        throw new RangeError("Invalid y position")
                    }
                    if (j + this.#top_left_position[1] < 0 || j + this.#top_left_position[1] >= this.playfield[0].length) {
                        throw new RangeError("Invalid x position")
                    }


                    let copy = [i + this.#top_left_position[0], j + this.#top_left_position[1]]

                    if (this.playfield[copy[0]][copy[1]].block !== "Empty") {
                        throw new RangeError("Colision")
                    }

                    copy.push(this.playfield[copy[0]][copy[1]].block)
                    this.#positions.push(copy)

                    this.playfield[copy[0]][copy[1]].changeColor(this.active_piece.piece)
                }
            }
        }
        this.drawTable()
    }

    #delete_piece() {
        for (const block of this.#positions) {
            this.playfield[block[0]][block[1]].changeColor(block[2])
        }

        this.#positions = []
    }

    rotatePieceLeft() {
        this.#delete_piece()

        const piece_positions = this.active_piece.piecePositions

        const temp = this.#rotation_index
        this.#rotation_index -= 1

        if (this.#rotation_index < 0) {
            this.#rotation_index = piece_positions.length - 1
        }

        try {
            this.#place_piece()
        } catch (error) {
            if (error instanceof RangeError) {
                this.#delete_piece()
                console.log("Wall kick")
                this.#rotation_index = temp
                this.#place_piece()
            } else {
                throw error
            }
        }
    }

    rotatePieceRight() {
        this.#delete_piece()

        const piece_positions = this.active_piece.piecePositions

        const temp = this.#rotation_index
        this.#rotation_index += 1

        if (this.#rotation_index === piece_positions.length) {
            this.#rotation_index = 0
        }

        try {
            this.#place_piece()
        } catch (error) {
            if (error instanceof RangeError) {
                this.#delete_piece()
                console.log("Wall kick")
                this.#rotation_index = temp
                this.#place_piece()
            } else {
                throw error
            }
        }
    }

    moveLeft() {
        this.#delete_piece()

        const temp = this.#top_left_position[1]
        this.#top_left_position[1] -= 1

        try {
            this.#place_piece()
        } catch (error) {
            if (error instanceof RangeError) {
                this.#delete_piece()
                console.log("Wall kick")
                this.#top_left_position[1] = temp
                this.#place_piece()
            } else {
                throw error
            }
        }

    }

    moveRight() {
        this.#delete_piece()

        const temp = this.#top_left_position[1]
        this.#top_left_position[1] += 1

        try {
            this.#place_piece()
        } catch (error) {
            if (error instanceof RangeError) {
                this.#delete_piece()
                console.log("Wall kick")
                this.#top_left_position[1] = temp
                this.#place_piece()
            } else {
                throw error
            }
        }
    }

    moveDown() {
        this.#delete_piece()

        const temp = this.#top_left_position[0]
        this.#top_left_position[0] += 1

        try {
            this.#place_piece()
        } catch (error) {
            if (error instanceof RangeError) {
                this.#delete_piece()

                this.#top_left_position[0] = temp
                this.#place_piece()

                this.active_piece = new Piece(this.pieces[this.pieces_index++])
                this.pieces_index %= this.pieces.length
                this.#create_piece()
            } else {
                throw error
            }
        }
    }

}

async function startup() {
    let table = document.querySelector(".playfield")
    let board = new Tetris(table)

    document.addEventListener("keydown", (event) => {
        //console.log(event)

        if (event.key.toLowerCase() === "z") {
            board.rotatePieceRight()
        } else if (event.key === "ArrowUp") {
            board.rotatePieceLeft()
        } else if (event.key === "ArrowLeft") {
            board.moveLeft()
        } else if (event.key === "ArrowRight") {
            board.moveRight()
        } else if (event.key === "ArrowDown") {
            board.moveDown()
        }
    })

    setInterval(() => {
        board.moveDown()
    }, 700)
}

document.addEventListener('DOMContentLoaded', startup)
