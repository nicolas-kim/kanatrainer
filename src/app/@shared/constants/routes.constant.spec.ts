import { RouteEnum } from 'app/@shared/enums/route.enum';
import { ROUTES } from './routes.constant';

describe('ROUTES', () => {
  const members = Object.values(RouteEnum).filter((v): v is RouteEnum => typeof v === 'number');

  it.each(members)('should define a non-empty path and fullPath for RouteEnum %s', (member) => {
    // Act
    const route = ROUTES[member];

    // Assert
    expect(route).toBeDefined();
    expect(route.path).not.toBe('');
    expect(route.fullPath).not.toBe('');
  });
});
