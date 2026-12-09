import { Raycaster, Vector2 } from '../three/three.module.js';

/**
 * @typedef {Object} MouseBindings
 * @property {string} [click] - action emitted on a click ( press and release without moving ), with its ray
 * @property {Object<string, string>} [keys] - KeyboardEvent.key -> action name
 */

/**
 * Mouse and keyboard device: pointer events with the ray under the cursor, an action on click,
 * actions on keys ( ignored while typing in a field ).
 */
export default class MouseInput {
	static clickTolerance = 4; /// css px moved between press and release

	#domElement;
	#camera;
	#bindings;
	#router;
	#raycaster = new Raycaster( );
	#pointer = new Vector2( );
	#downAt; /// { x, y } of the press

	/**
	 * @param {HTMLElement} domElement - canvas
	 * @param {import( "../three/three.module.js" ).Camera} camera
	 * @param {MouseBindings} [bindings]
	 */
	constructor ( domElement, camera, bindings = { } ) {
		this.#domElement = domElement;
		this.#camera = camera;
		this.#bindings = bindings;
	}

	/** @param {import( "./InputRouter.js" ).default} router */
	attach ( router ) {
		this.#router = router;

		this.#domElement.addEventListener( "pointerdown", ( event ) => this.#onPointerDown( event ) );
		this.#domElement.addEventListener( "pointermove", ( event ) => this.#onPointer( event, "move" ) );
		this.#domElement.addEventListener( "pointerup", ( event ) => this.#onPointerUp( event ) );
		window.addEventListener( "keydown", ( event ) => this.#onKeyDown( event ) );
	}

	/** @param {PointerEvent} event */
	#onPointerDown ( event ) {
		this.#downAt = { x: event.clientX, y: event.clientY };
		this.#onPointer( event, "down" );
	}

	/** @param {PointerEvent} event */
	#onPointerUp ( event ) {
		this.#onPointer( event, "up" );

		const downAt = this.#downAt;
		this.#downAt = undefined;
		if ( downAt === undefined || this.#bindings.click === undefined || event.button != 0 ) {
			return;
		}

		const moved = Math.hypot( event.clientX - downAt.x, event.clientY - downAt.y );
		if ( moved <= MouseInput.clickTolerance ) {
			this.#router.emitAction( { name: this.#bindings.click, source: "mouse", ray: this.#rayOf( event ).clone( ) } );
		}
	}

	/**
	 * @param {PointerEvent} event
	 * @param {"down"|"move"|"up"} phase
	 */
	#onPointer ( event, phase ) {
		this.#router.emitPointer( { source: "mouse", phase, ray: this.#rayOf( event ).clone( ) } );
	}

	/** @param {KeyboardEvent} event */
	#onKeyDown ( event ) {
		const target = event.target;
		if ( target?.isContentEditable || [ "INPUT", "TEXTAREA", "SELECT" ].includes( target?.tagName ) ) {
			return;
		}

		const name = this.#bindings.keys?.[ event.key ];
		if ( name !== undefined && !event.repeat ) {
			this.#router.emitAction( { name, source: "keyboard" } );
		}
	}

	/**
	 * @param {PointerEvent} event
	 * @returns {import( "../three/three.module.js" ).Ray}
	 */
	#rayOf ( event ) {
		const rect = this.#domElement.getBoundingClientRect( );
		this.#pointer.set(
			( ( event.clientX - rect.left ) / rect.width ) * 2 - 1,
			- ( ( event.clientY - rect.top ) / rect.height ) * 2 + 1,
		);
		this.#raycaster.setFromCamera( this.#pointer, this.#camera );
		return this.#raycaster.ray;
	}
}
