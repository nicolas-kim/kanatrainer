import { TestBed } from '@angular/core/testing';
import { LocalStorageService } from './local-storage.service';

describe('LocalStorageService', () => {
  let service: LocalStorageService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(LocalStorageService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  it('should return the stored value', () => {
    // Arrange
    localStorage.setItem('k', JSON.stringify(42));

    // Act
    const result = service.read('k', 0);

    // Assert
    expect(result).toBe(42);
  });

  it('should return the fallback when the key is absent', () => {
    // Act
    const result = service.read('missing', 'fallback');

    // Assert
    expect(result).toBe('fallback');
  });

  it('should return the fallback without throwing when JSON is invalid', () => {
    // Arrange
    localStorage.setItem('k', '{not json');

    // Act
    const result = service.read('k', 'fallback');

    // Assert
    expect(result).toBe('fallback');
  });

  it('should round-trip an object through write and read', () => {
    // Arrange
    const value = { a: 1, b: ['x', 'y'] };

    // Act
    service.write('k', value);

    // Assert
    expect(service.read('k', null)).toEqual(value);
  });

  it('should remove a key', () => {
    // Arrange
    service.write('k', 1);

    // Act
    service.remove('k');

    // Assert
    expect(service.read('k', 'gone')).toBe('gone');
  });

  it('should move a value to its new key and drop the old one', () => {
    // Arrange
    localStorage.setItem('old', '{"a":1}');

    // Act
    service.renameKey('old', 'new');

    // Assert
    expect(localStorage.getItem('new')).toBe('{"a":1}');
    expect(localStorage.getItem('old')).toBeNull();
  });

  it('should keep the value under the new key when both keys exist', () => {
    // Arrange
    localStorage.setItem('old', '1');
    localStorage.setItem('new', '2');

    // Act
    service.renameKey('old', 'new');

    // Assert
    expect(localStorage.getItem('new')).toBe('2');
    expect(localStorage.getItem('old')).toBeNull();
  });

  it('should do nothing when the old key is absent', () => {
    // Act
    service.renameKey('old', 'new');

    // Assert
    expect(localStorage.getItem('new')).toBeNull();
  });

  it('should degrade to the fallback when localStorage throws', () => {
    // Arrange
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('denied');
    });

    // Act / Assert
    expect(service.read('k', 'fallback')).toBe('fallback');
    expect(() => service.write('k', 1)).not.toThrow();
    expect(() => service.remove('k')).not.toThrow();
    expect(() => service.renameKey('k', 'k2')).not.toThrow();
  });
});
