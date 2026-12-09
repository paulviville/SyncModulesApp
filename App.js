/**
 * @typedef {Object} AppContext
 * @property {import( "./ClientSession.js" ).default} session - always present
 * @property {import( "./Stage.js" ).default} [stage] - absent for a headless app
 * @property {import( "./InputRouter.js" ).default} [input] - absent for a headless app
 */

/**
 * Base class of the applications: the logic using the modules. Extend it, override start, update
 * and dispose ( calling super ).
 *
 * An app talks to the session ( modules ), asks the stage ( views, picking ) and listens to the input
 * intents: never to a device nor to the network.
 * With a stage, update runs each frame after the input. Without, every 1 / App.headlessRate s.
 */
export default class App {
	static headlessRate = 30; /// updates per second without a stage

	#session;
	#stage;
	#input;
	#disposers = [ ];
	#running = false;

	/** @param {AppContext} context */
	constructor ( { session, stage, input } ) {
		this.#session = session;
		this.#stage = stage;
		this.#input = input;
	}

	/** @returns {import( "./ClientSession.js" ).default} */
	get session ( ) {
		return this.#session;
	}

	/** @returns {import( "./Stage.js" ).default|undefined} */
	get stage ( ) {
		return this.#stage;
	}

	/** @returns {import( "./InputRouter.js" ).default|undefined} */
	get input ( ) {
		return this.#input;
	}

	/** @returns {boolean} */
	get running ( ) {
		return this.#running;
	}

	/**
	 * Starts the updates. Extend to set up the app, calling super.start( ).
	 */
	start ( ) {
		if ( this.#running ) {
			return;
		}
		this.#running = true;

		if ( this.#stage ) {
			this.track( this.#stage.addFrameCallback( ( time, frame ) => this.update( time, frame ) ) );
		} else {
			const start = performance.now( );
			const interval = setInterval( ( ) => this.update( performance.now( ) - start ), 1000 / App.headlessRate );
			this.track( ( ) => clearInterval( interval ) );
		}
	}

	/**
	 * Called once per frame. Override.
	 * @param {number} time - ms
	 * @param {XRFrame} [frame]
	 */
	update ( time, frame ) {
	}

	/**
	 * Stops the updates and calls every tracked unsubscribe. Extend to clean up, calling super.dispose( ).
	 */
	dispose ( ) {
		this.#disposers.splice( 0 ).reverse( ).forEach( dispose => dispose( ) );
		this.#running = false;
	}

	/**
	 * Keeps an unsubscribe ( module setOnChange, input on*, … ), called by dispose.
	 * @param {( ) => void} dispose
	 * @returns {( ) => void} dispose
	 */
	track ( dispose ) {
		this.#disposers.push( dispose );
		return dispose;
	}

	/**
	 * Listens to a change of a module ( or of the registry ) until dispose.
	 * @param {import( "../SyncModules/Core/ModuleCore.js" ).default} module
	 * @param {string} change - module commands value
	 * @param {Function} callback
	 * @returns {( ) => void} unsubscribe
	 */
	listen ( module, change, callback ) {
		return this.track( module.setOnChange( change, callback ) );
	}
}
