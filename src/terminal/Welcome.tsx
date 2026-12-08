import { profile } from "../data/profile";

const banner = String.raw`
*******            **                    **   **
/**////**          /**                   /**  **
/**   /**  *****  ******  *****  ******  /** **    ******   **********
/*******  **///**///**/  **///**//**//*  /****    //////** //**//**//**
/**////  /*******  /**  /******* /** /   /**/**    *******  /** /** /**
/**      /**////   /**  /**////  /**     /**//**  **////**  /** /** /**
/**      //******  //** //******/***     /** //**//******** *** /** /**
//        //////    //   ////// ///      //   //  //////// ///  //  //`;

const Welcome = () => (
  <div data-testid="welcome">
    <pre className="t-banner t-primary" aria-label={profile.name}>
      {banner}
    </pre>
    <p>
      {profile.headline} <span className="t-dim">{profile.role}.</span>
    </p>
    <p>
      Type <span className="t-primary">help</span> for commands,{" "}
      <span className="t-primary">projects</span> to see my work, or{" "}
      <span className="t-primary">ls</span> to look around.
    </p>
  </div>
);

export default Welcome;
