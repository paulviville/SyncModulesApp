/**
 * @typedef {Object} ActionEvent
 * @property {string} name - action name, from the device bindings
 * @property {string} source - "mouse", "keyboard", "left", "right"…
 * @property {import( "../three/three.module.js" ).Ray} [ray] - pointing ray of the source, world space
 */

/**
 * @typedef {Object} PointerEvent
 * @property {string} source
 * @property {"down"|"move"|"up"} phase
 * @property {import( "../three/three.module.js" ).Ray} ray - world space
 */

/**
 * @typedef {Object} Pose
 * @property {number[]} translation
 * @property {number[]} rotation - quaternion
 */

/**
 * @typedef {Object} InputDevice
 * @property {( router: InputRouter ) => void} attach - the device emits through the router
 * @property {( time: number, frame?: XRFrame ) => void} [update] - once per frame
 */

/**
 * Turns the devices input into abstract intents: named actions, named axes, pointers and poses.
 * Apps listen to intents, never to devices: the bindings ( button or key -> action name ) belong to
 * the devices, set by the client.
 *
 * Every on* method returns its unsubscribe.
 */
export default class InputRouter {
	#devices = [ ];
	#actions = new Map( ); /// name -> callbacks
	#axes = new Map( ); /// name -> callbacks
	#poses = new Map( ); /// target -> callbacks
	#pointers = [ ];

	/**
	 * @param {InputDevice[]} [devices]
	 * @param {import( "./Stage.js" ).default} [stage] - updates the devices each frame, before the apps
	 */
	constructor ( devices = [ ], stage ) {
		devices.forEach( device => this.addDevice( device ) );
		stage?.addFrameCallback( ( time, frame ) => this.update( time, frame ) );
	}

	/** @param {InputDevice} device */
	addDevice ( device ) {
		this.#devices.push( device );
		device.attach( this );
	}

	/**
	 * @param {number} time
	 * @param {XRFrame} [frame]
	 */
	update ( time, frame ) {
		for ( const device of this.#devices ) {
			device.update?.( time, frame );
		}
	}

	/**
	 * @param {string} name
	 * @param {( event: ActionEvent ) => void} callback
	 * @returns {( ) => void}
	 */
	onAction ( name, callback ) {
		return InputRouter.#subscribe( this.#actions, name, callback );
	}

	/**
	 * @param {string} name
	 * @param {( x: number, y: number, source: string ) => void} callback - x, y in -1..1
	 * @returns {( ) => void}
	 */
	onAxis ( name, callback ) {
		return InputRouter.#subscribe( this.#axes, name, callback );
	}

	/**
	 * @param {string} target - "head", "left", "right" ( pointing ), "leftGrip", "rightGrip" ( holding )
	 * @param {( pose: Pose ) => void} callback
	 * @returns {( ) => void}
	 */
	onPose ( target, callback ) {
		return InputRouter.#subscribe( this.#poses, target, callback );
	}

	/**
	 * @param {( event: PointerEvent ) => void} callback
	 * @returns {( ) => void}
	 */
	onPointer ( callback ) {
		this.#pointers.push( callback );
		return ( ) => InputRouter.#remove( this.#pointers, callback );
	}

	/// emitted by the devices

	/** @param {ActionEvent} event */
	emitAction ( event ) {
		this.#actions.get( event.name )?.slice( ).forEach( callback => callback( event ) );
	}

	/**
	 * @param {string} name
	 * @param {number} x
	 * @param {number} y
	 * @param {string} source
	 */
	emitAxis ( name, x, y, source ) {
		this.#axes.get( name )?.slice( ).forEach( callback => callback( x, y, source ) );
	}

	/**
	 * @param {string} target
	 * @param {Pose} pose
	 */
	emitPose ( target, pose ) {
		this.#poses.get( target )?.slice( ).forEach( callback => callback( pose ) );
	}

	/** @param {PointerEvent} event */
	emitPointer ( event ) {
		this.#pointers.slice( ).forEach( callback => callback( event ) );
	}

	/**
	 * @param {Map<string, Function[]>} map
	 * @param {string} key
	 * @param {Function} callback
	 * @returns {( ) => void}
	 */
	static #subscribe ( map, key, callback ) {
		if ( !map.has( key ) ) {
			map.set( key, [ ] );
		}
		const callbacks = map.get( key );
		callbacks.push( callback );

		return ( ) => InputRouter.#remove( callbacks, callback );
	}

	/**
	 * @param {Function[]} callbacks
	 * @param {Function} callback
	 */
	static #remove ( callbacks, callback ) {
		const index = callbacks.indexOf( callback );
		if ( index != -1 ) {
			callbacks.splice( index, 1 );
		}
	}
}
