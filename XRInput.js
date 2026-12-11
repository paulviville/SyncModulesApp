import { Quaternion, Ray, Vector3 } from '../three/three.module.js';
import XRInputListener from "./XRInputListener.js";

/**
 * @typedef {Object} XRButtonBinding
 * @property {"left"|"right"} hand
 * @property {number} index - 0: select, 1: grip, 3: joystick, 4: a/x, 5: b/y
 * @property {"buttonDown"|"buttonUp"|"buttonHeld"|"touchStart"|"touchEnd"} event
 */

/**
 * @typedef {Object} XRBindings
 * @property {Object<string, XRButtonBinding>} [actions] - action name -> button
 * @property {Object<string, "left"|"right">} [axes] - axis name -> joystick hand
 * @property {Object<string, number>} [pointers] - hand -> button driving its pointer ( down, move, up )
 */

const FORWARD = new Vector3( 0, 0, -1 );

/**
 * WebXR controllers device: actions on buttons, axes on joysticks, pointers on the target rays,
 * poses of the head, target rays and grips. Processed each frame while presenting.
 */
export default class XRInput {
	#xr;
	#bindings;
	#listener;
	#router;
	#rays = { left: undefined, right: undefined }; /// last target ray of each hand

	/**
	 * @param {import( "../three/three.module.js" ).WebXRManager} xr - renderer.xr
	 * @param {XRBindings} [bindings]
	 */
	constructor ( xr, bindings = { } ) {
		this.#xr = xr;
		this.#bindings = bindings;
		this.#listener = new XRInputListener( xr );
	}

	/** @param {import( "./InputRouter.js" ).default} router */
	attach ( router ) {
		this.#router = router;
		const listener = this.#listener;

		this.#xr.addEventListener( "sessionstart", ( ) => listener.sessionStart( ) );
		this.#xr.addEventListener( "sessionend", ( ) => {
			listener.sessionEnd( );
			this.#rays = { left: undefined, right: undefined };
		} );

		for ( const [ name, { hand, index, event } ] of Object.entries( this.#bindings.actions ?? { } ) ) {
			listener.addButtonCallback( hand, index, event, ( ) => {
				router.emitAction( { name, source: hand, ray: this.#rays[ hand ]?.clone( ) } );
			} );
		}

		for ( const [ name, hand ] of Object.entries( this.#bindings.axes ?? { } ) ) {
			listener.addAxesCallback( hand, ( x, y ) => router.emitAxis( name, x, y, hand ) );
		}

		for ( const [ hand, index ] of Object.entries( this.#bindings.pointers ?? { } ) ) {
			listener.addButtonCallback( hand, index, "buttonDown", ( ) => this.#emitPointer( hand, "down" ) );
			listener.addButtonCallback( hand, index, "buttonUp", ( ) => this.#emitPointer( hand, "up" ) );
		}

		for ( const target of [ "head", "left", "right", "leftGrip", "rightGrip" ] ) {
			listener.addMoveCallback( target, ( pose ) => {
				if ( target == "left" || target == "right" ) {
					this.#rays[ target ] = XRInput.#rayOf( pose );
					if ( this.#bindings.pointers?.[ target ] !== undefined ) {
						this.#emitPointer( target, "move" );
					}
				}
				router.emitPose( target, pose );
			} );
		}
	}

	/**
	 * @param {number} time
	 * @param {XRFrame} [frame]
	 */
	update ( time, frame ) {
		if ( this.#xr.isPresenting && frame ) {
			this.#listener.process( frame );
		}
	}

	/**
	 * @param {"left"|"right"} hand
	 * @param {"down"|"move"|"up"} phase
	 */
	#emitPointer ( hand, phase ) {
		const ray = this.#rays[ hand ];
		if ( ray === undefined ) {
			return;
		}

		this.#router.emitPointer( { source: hand, phase, ray: ray.clone( ) } );
	}

	/**
	 * Ray of a target ray pose: from its position, along its -z.
	 * @param {import( "./InputRouter.js" ).Pose} pose
	 * @returns {Ray}
	 */
	static #rayOf ( { translation, rotation } ) {
		const origin = new Vector3( ).fromArray( translation );
		const direction = FORWARD.clone( ).applyQuaternion( new Quaternion( ).fromArray( rotation ) );
		return new Ray( origin, direction );
	}
}
